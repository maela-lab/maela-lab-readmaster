import type { Chapter, Document, PageRange } from '../../types'
import { computeReadability } from '../../utils/readability'
import { BASE_WPM, countWords, readingMinutes } from '../../utils/text'
import { ImportError } from './errors'

/** Bloc de texte produit par un extracteur. */
export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string; sourcePage?: number }

/** Résultat brut d'un extracteur, avant structuration. */
export interface Extracted {
  title?: string
  author?: string
  language?: string
  blocks: Block[]
  /** Chapitres explicites (EPUB, plan PDF). Sinon dérivés des titres. */
  chapters?: { title: string; blockIndex: number }[]
  warnings?: string[]
}

export const WORDS_PER_PAGE = 300

const clean = (s: string) => s.replace(/[\s ​﻿]+/g, ' ').trim()

export function paginate(paragraphStarts: number[], wordCount: number, target = WORDS_PER_PAGE): PageRange[] {
  const pages: PageRange[] = []
  let start = 0
  for (let i = 0; i < paragraphStarts.length; i++) {
    const ps = paragraphStarts[i]
    const pe = i + 1 < paragraphStarts.length ? paragraphStarts[i + 1] : wordCount
    const curLen = ps - start
    // on ferme la page avant ce paragraphe s'il la ferait trop déborder
    if (curLen >= target * 0.5 && curLen + (pe - ps) > target * 1.25) {
      pages.push({ startWord: start, endWord: ps })
      start = ps
    }
    // un paragraphe très long est découpé en pages de `target` mots
    while (pe - start > target * 1.5) {
      pages.push({ startWord: start, endWord: start + target })
      start += target
    }
  }
  if (wordCount > start) pages.push({ startWord: start, endWord: wordCount })
  return pages
}

/** Champs dérivés à partir du seul texte (paragraphes séparés par une ligne vide). */
export function deriveFromContent(content: string) {
  const paragraphs = content.split(/\n{2,}/)
  const paragraphStarts: number[] = []
  let words = 0
  for (const p of paragraphs) {
    const n = countWords(p)
    if (n === 0) continue
    paragraphStarts.push(words)
    words += n
  }
  return {
    wordCount: words,
    charCount: content.length,
    paragraphStarts,
    pages: paginate(paragraphStarts, words),
    estimatedMinutes: Math.round(readingMinutes(words, BASE_WPM) * 10) / 10,
    readability: computeReadability(content),
  }
}

export interface BuildMeta {
  title: string
  format: Document['format']
  language: string
  originalFileName?: string
  fileSize?: number
}

/** Transforme les blocs extraits en un document prêt à être enregistré. */
export function buildDocument(extracted: Extracted, meta: BuildMeta): Omit<Document, 'id'> {
  // 1) nettoyage + suppression des blocs vides
  const blocks: Block[] = []
  const blockMap = new Map<number, number>() // index d'origine -> index après nettoyage
  extracted.blocks.forEach((b, i) => {
    const text = clean(b.text)
    if (!text) return
    blockMap.set(i, blocks.length)
    blocks.push({ ...b, text })
  })
  if (blocks.length === 0) throw new ImportError('empty')

  // 2) contenu et index de mots par bloc
  const content = blocks.map((b) => b.text).join('\n\n')
  const blockStartWord: number[] = []
  let words = 0
  for (const b of blocks) {
    blockStartWord.push(words)
    words += countWords(b.text)
  }
  if (words === 0) throw new ImportError('empty')

  // 3) chapitres : explicites, sinon dérivés des titres (niveaux 1-2, puis tous)
  let chapters: Chapter[] = []
  const toChapter = (title: string, blockIdx: number): Chapter => ({
    id: '',
    title: clean(title).slice(0, 120) || 'Sans titre',
    startWord: blockStartWord[blockIdx] ?? 0,
  })
  if (extracted.chapters?.length) {
    for (const c of extracted.chapters) {
      // premier bloc conservé à partir de l'index d'origine
      let idx = c.blockIndex
      while (idx < extracted.blocks.length && !blockMap.has(idx)) idx++
      const mapped = blockMap.get(idx)
      if (mapped !== undefined) chapters.push(toChapter(c.title, mapped))
    }
  } else {
    const heads = blocks.map((b, i) => ({ b, i })).filter((x) => x.b.type === 'heading')
    const main = heads.filter((x) => x.b.type === 'heading' && x.b.level <= 2)
    chapters = (main.length ? main : heads).map((x) => toChapter(x.b.text, x.i))
    // un « chapitre » qui ne contient que son titre (ex. titre du livre juste avant « Chapitre 1 ») n'en est pas un
    chapters = chapters.filter((c, i) => {
      const next = chapters[i + 1]?.startWord
      return next === undefined || next - c.startWord >= 8
    })
  }
  // dédoublonnage : deux chapitres sur le même mot -> on garde le premier
  chapters = chapters
    .filter((c, i, arr) => i === 0 || c.startWord !== arr[i - 1].startWord)
    .map((c, i) => ({ ...c, id: `ch-${i}` }))

  // 4) statistiques
  const derived = deriveFromContent(content)
  const now = Date.now()
  return {
    title: meta.title,
    author: extracted.author,
    format: meta.format,
    language: meta.language,
    content,
    ...derived,
    chapters,
    originalFileName: meta.originalFileName,
    fileSize: meta.fileSize,
    importWarnings: extracted.warnings?.length ? extracted.warnings : undefined,
    tags: [],
    status: 'new',
    favorite: false,
    progress: 0,
    addedAt: now,
    updatedAt: now,
  }
}
