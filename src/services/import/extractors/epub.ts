import { ImportError } from '../errors'
import { htmlToBlocks } from '../htmlBlocks'
import type { Block, Extracted } from '../structure'
import { countWords } from '../../../utils/text'

const parseXml = (s: string, what: string) => {
  const d = new DOMParser().parseFromString(s, 'application/xml')
  if (d.getElementsByTagName('parsererror').length) throw new ImportError('corrupt', `${what} illisible`)
  return d
}

/** Résout `href` relativement au dossier de `base` (chemins ZIP, séparateur « / »). */
function resolvePath(base: string, href: string): string {
  const clean = decodeURIComponent(href.split('#')[0])
  const parts = (base.includes('/') ? base.slice(0, base.lastIndexOf('/')) : '').split('/').filter(Boolean)
  for (const seg of clean.split('/')) {
    if (seg === '..') parts.pop()
    else if (seg !== '.' && seg !== '') parts.push(seg)
  }
  return parts.join('/')
}

const meta = (opf: Document, name: string) =>
  Array.from(opf.getElementsByTagName('*')).find((e) => e.localName === name)?.textContent?.trim() || undefined

export async function extractEpub(file: File): Promise<Extracted> {
  const JSZip = (await import('jszip')).default
  let zip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer())
  } catch {
    throw new ImportError('corrupt', 'archive ZIP invalide')
  }

  // DRM : tout algorithme de chiffrement autre que l'obfuscation de polices
  const enc = await zip.file('META-INF/encryption.xml')?.async('string')
  if (enc) {
    const algos = Array.from(enc.matchAll(/Algorithm="([^"]+)"/g)).map((m) => m[1])
    if (algos.some((a) => !/embedding|obfuscation/i.test(a))) throw new ImportError('encrypted', 'EPUB protégé par DRM')
  }

  const containerXml = await zip.file('META-INF/container.xml')?.async('string')
  if (!containerXml) throw new ImportError('corrupt', 'container.xml manquant')
  const container = parseXml(containerXml, 'container.xml')
  const opfPath = container.getElementsByTagName('rootfile')[0]?.getAttribute('full-path')
  if (!opfPath) throw new ImportError('corrupt', 'fichier OPF introuvable')
  const opfXml = await zip.file(opfPath)?.async('string')
  if (!opfXml) throw new ImportError('corrupt', 'fichier OPF manquant')
  const opf = parseXml(opfXml, 'OPF')

  const manifest = new Map<string, { href: string; type: string }>()
  for (const it of Array.from(opf.getElementsByTagName('item'))) {
    const id = it.getAttribute('id')
    const href = it.getAttribute('href')
    if (id && href) manifest.set(id, { href, type: it.getAttribute('media-type') ?? '' })
  }
  const spine = Array.from(opf.getElementsByTagName('itemref'))
    .filter((r) => r.getAttribute('linear') !== 'no')
    .map((r) => manifest.get(r.getAttribute('idref') ?? ''))
    .filter((x): x is { href: string; type: string } => !!x && /x?html/i.test(x.type))
  if (spine.length === 0) throw new ImportError('corrupt', 'aucun chapitre dans le sommaire')

  const blocks: Block[] = []
  const chapters: { title: string; blockIndex: number }[] = []
  let n = 0
  for (const item of spine) {
    const entry = zip.file(resolvePath(opfPath, item.href))
    if (!entry) continue
    const html = await entry.async('string')
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const itemBlocks = htmlToBlocks(doc.body)
    const words = itemBlocks.reduce((s, b) => s + countWords(b.text), 0)
    if (words === 0) continue
    // les pages quasi vides (couverture, page de titre) n'ouvrent pas de chapitre
    if (words >= 30) {
      n++
      const heading = itemBlocks.find((b) => b.type === 'heading')
      chapters.push({ title: heading?.text || `Chapitre ${n}`, blockIndex: blocks.length })
    }
    blocks.push(...itemBlocks)
  }

  return {
    title: meta(opf, 'title'),
    author: meta(opf, 'creator'),
    language: meta(opf, 'language')?.slice(0, 2).toLowerCase(),
    blocks,
    chapters: chapters.length > 1 ? chapters : undefined,
  }
}
