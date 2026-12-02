import { ImportError } from '../errors'
import type { Block, Extracted } from '../structure'

export type ProgressFn = (p: { stage: string; fraction?: number }) => void

interface Line {
  y: number
  h: number
  text: string
}

const SENTENCE_END = /[.!?:;…»”"')\]]\s*$/
/** Percentile (0..1). On utilise le 30e : les interlignes « de paragraphe » sont plus grands et plus rares. */
const percentile = (xs: number[], q: number) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(s.length * q))]
}

/** Regroupe les fragments de texte d'une page en lignes (selon leur ordonnée). */
function toLines(items: ReadonlyArray<unknown>): Line[] {
  const lines: Line[] = []
  let cur: Line | null = null
  let lastEnd = 0
  for (const raw of items) {
    const it = raw as { str?: string; transform?: number[]; width?: number; height?: number }
    if (typeof it.str !== 'string' || !it.transform) continue
    if (it.str === '') continue
    const x = it.transform[4]
    const y = it.transform[5]
    const h = it.height || Math.abs(it.transform[3]) || 10
    if (!cur || Math.abs(y - cur.y) > h * 0.5) {
      cur = { y, h, text: it.str }
      lines.push(cur)
    } else {
      const needSpace = x - lastEnd > h * 0.2 && !cur.text.endsWith(' ') && !it.str.startsWith(' ')
      cur.text += (needSpace ? ' ' : '') + it.str
    }
    lastEnd = x + (it.width ?? 0)
  }
  return lines.map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter((l) => l.text)
}

const isPageNumber = (t: string) => /^[-–—\s]*\d{1,4}[-–—\s]*$/.test(t) || /^page\s+\d+(\s*\/\s*\d+)?$/i.test(t)

/** Découpe les lignes en paragraphes d'après les interlignes, et recolle les mots coupés. */
function toParagraphs(lines: Line[]): string[] {
  if (lines.length && isPageNumber(lines[0].text)) lines = lines.slice(1)
  if (lines.length && isPageNumber(lines[lines.length - 1].text)) lines = lines.slice(0, -1)
  if (!lines.length) return []

  const gaps: number[] = []
  for (let i = 1; i < lines.length; i++) {
    const g = lines[i - 1].y - lines[i].y
    if (g > 0) gaps.push(g)
  }
  const normal = percentile(gaps, 0.3) || lines[0].h * 1.2

  const out: string[] = []
  let cur = lines[0].text
  for (let i = 1; i < lines.length; i++) {
    const gap = lines[i - 1].y - lines[i].y
    if (gap > normal * 1.5 || gap < 0) {
      out.push(cur)
      cur = lines[i].text
    } else cur = joinLines(cur, lines[i].text)
  }
  out.push(cur)
  return out
}

function joinLines(a: string, b: string): string {
  if (/[­]$/.test(a)) return a.slice(0, -1) + b
  if (/[A-Za-zÀ-ÿ]-$/.test(a) && /^[a-zà-ÿ]/.test(b)) return a.slice(0, -1) + b
  return a + ' ' + b
}

async function setupWorker(pdfjs: typeof import('pdfjs-dist/legacy/build/pdf.mjs')) {
  if (pdfjs.GlobalWorkerOptions.workerSrc) return
  const url = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = url
}

export async function extractPdf(file: File, onProgress?: ProgressFn): Promise<Extracted> {
  const buffer = await file.arrayBuffer()
  const head = new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(1024, buffer.byteLength)))
  if (!head.includes('%PDF-')) throw new ImportError('corrupt', "ce n'est pas un PDF valide")

  // build « legacy » : compatible navigateurs sans Promise.try (Safari < 18.2, Firefox < 134…)
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  await setupWorker(pdfjs)

  let pdf
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise
  } catch (e) {
    const name = (e as { name?: string })?.name
    if (name === 'PasswordException') throw new ImportError('encrypted', 'PDF protégé par mot de passe')
    throw new ImportError('corrupt', name === 'InvalidPDFException' ? 'structure PDF invalide' : undefined)
  }

  try {
    const blocks: Block[] = []
    let emptyPages = 0
    let totalChars = 0

    for (let p = 1; p <= pdf.numPages; p++) {
      onProgress?.({ stage: `Lecture de la page ${p}/${pdf.numPages}`, fraction: p / pdf.numPages })
      let paragraphs: string[] = []
      try {
        const page = await pdf.getPage(p)
        const content = await page.getTextContent()
        paragraphs = toParagraphs(toLines(content.items))
        page.cleanup()
      } catch {
        // page illisible : on la compte comme vide et on continue
      }
      if (paragraphs.length === 0) {
        emptyPages++
        continue
      }
      const pageIdx = p - 1 // index 0-based, comme dans le plan du PDF
      paragraphs.forEach((para, k) => {
        totalChars += para.length
        const prev = blocks[blocks.length - 1]
        // paragraphe coupé par un saut de page : on recolle
        if (k === 0 && prev && prev.type === 'paragraph' && prev.sourcePage === pageIdx - 1 && !SENTENCE_END.test(prev.text) && /^[a-zà-ÿ]/.test(para)) {
          prev.text = joinLines(prev.text, para)
          prev.sourcePage = pageIdx
        } else blocks.push({ type: 'paragraph', text: para, sourcePage: pageIdx })
      })
    }

    // Scan sans couche texte : presque aucun caractère extrait
    if (totalChars < 50 || totalChars / pdf.numPages < 20) throw new ImportError('scanned')

    const warnings: string[] = []
    if (emptyPages > 0) warnings.push(`${emptyPages} page(s) sans texte (images ou pages blanches) ignorée(s).`)

    // Métadonnées
    let title: string | undefined
    let author: string | undefined
    try {
      const info = ((await pdf.getMetadata()).info ?? {}) as { Title?: string; Author?: string }
      const t = info.Title?.trim()
      if (t && t.length > 2 && !/^microsoft word/i.test(t) && !/\.(docx?|indd|tex)$/i.test(t)) title = t
      author = info.Author?.trim() || undefined
    } catch {
      /* métadonnées absentes */
    }

    // Chapitres depuis le plan (signets) du PDF
    let chapters: Extracted['chapters']
    try {
      let outline = await pdf.getOutline()
      if (outline?.length === 1 && outline[0].items?.length) outline = outline[0].items
      if (outline && outline.length > 1) {
        const found: { title: string; blockIndex: number }[] = []
        for (const o of outline) {
          let dest = o.dest
          if (typeof dest === 'string') dest = await pdf.getDestination(dest)
          if (!Array.isArray(dest) || dest[0] == null) continue
          const pageIdx = typeof dest[0] === 'object' ? await pdf.getPageIndex(dest[0]) : Number(dest[0])
          const blockIndex = blocks.findIndex((b) => b.type === 'paragraph' && (b.sourcePage ?? 0) >= pageIdx)
          if (blockIndex >= 0 && o.title?.trim()) found.push({ title: o.title.trim(), blockIndex })
        }
        if (found.length > 1) chapters = found
      }
    } catch {
      /* plan absent ou invalide : pas de chapitres */
    }

    return { title, author, blocks, chapters, warnings }
  } finally {
    void pdf.loadingTask.destroy()
  }
}
