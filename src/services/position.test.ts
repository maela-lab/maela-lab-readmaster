import { describe, it, expect, beforeEach } from 'vitest'
import 'fake-indexeddb/auto'
import { db } from './db'
import {
  getPosition,
  savePosition,
  pageForWord,
  paragraphForWord,
  chapterForWord,
  computeProgress,
} from './position'
import type { Document } from '../types'

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

function makeDoc(overrides: Partial<Document> = {}): Document {
  return {
    title: 'Test',
    format: 'paste',
    language: 'fr',
    content: Array.from({ length: 100 }, (_, i) => `mot${i}`).join(' '),
    wordCount: 100,
    charCount: 500,
    chapters: [
      { id: 'ch-0', title: 'Introduction', startWord: 0 },
      { id: 'ch-1', title: 'Développement', startWord: 30 },
      { id: 'ch-2', title: 'Conclusion', startWord: 70 },
    ],
    paragraphStarts: [0, 20, 40, 60, 80],
    pages: [
      { startWord: 0, endWord: 25 },
      { startWord: 25, endWord: 50 },
      { startWord: 50, endWord: 75 },
      { startWord: 75, endWord: 100 },
    ],
    estimatedMinutes: 1,
    readability: { score: 60, level: 'standard', sentenceCount: 10, avgSentenceLength: 10, avgSyllablesPerWord: 2 },
    tags: [],
    status: 'new',
    favorite: false,
    progress: 0,
    addedAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  }
}

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

describe('position service', () => {
  let docId: number

  beforeEach(async () => {
    // Reset la DB entre les tests
    await db.delete()
    await db.open()
    docId = (await db.documents.add(makeDoc())) as number
  })

  it('getPosition retourne undefined quand aucune position', async () => {
    expect(await getPosition(docId)).toBeUndefined()
  })

  it('savePosition crée une position puis la met à jour', async () => {
    await savePosition(docId, 42, 'ch-1')
    const pos = await getPosition(docId)
    expect(pos).toBeDefined()
    expect(pos!.documentId).toBe(docId)
    expect(pos!.wordIndex).toBe(42)
    expect(pos!.chapterId).toBe('ch-1')

    // Mise à jour
    await savePosition(docId, 80, 'ch-2')
    const pos2 = await getPosition(docId)
    expect(pos2!.wordIndex).toBe(80)
    expect(pos2!.chapterId).toBe('ch-2')
    // C'est le même enregistrement
    expect(pos2!.id).toBe(pos!.id)
  })

  it('savePosition met à jour la progression du document', async () => {
    await savePosition(docId, 50)
    const doc = await db.documents.get(docId)
    expect(doc!.progress).toBeCloseTo(0.5)
    expect(doc!.status).toBe('reading')
  })

  it('savePosition marque le document comme "finished" à ≥98%', async () => {
    await savePosition(docId, 99)
    const doc = await db.documents.get(docId)
    expect(doc!.status).toBe('finished')
  })
})

describe('pageForWord', () => {
  const pages = [
    { startWord: 0, endWord: 25 },
    { startWord: 25, endWord: 50 },
    { startWord: 50, endWord: 75 },
    { startWord: 75, endWord: 100 },
  ]

  it('retourne la bonne page', () => {
    expect(pageForWord(pages, 0)).toBe(0)
    expect(pageForWord(pages, 24)).toBe(0)
    expect(pageForWord(pages, 25)).toBe(1)
    expect(pageForWord(pages, 74)).toBe(2)
    expect(pageForWord(pages, 99)).toBe(3)
  })

  it('retourne la dernière page pour un index très grand', () => {
    expect(pageForWord(pages, 200)).toBe(3)
  })
})

describe('paragraphForWord', () => {
  const starts = [0, 20, 40, 60, 80]

  it('retourne le bon paragraphe', () => {
    expect(paragraphForWord(starts, 0)).toBe(0)
    expect(paragraphForWord(starts, 19)).toBe(0)
    expect(paragraphForWord(starts, 20)).toBe(1)
    expect(paragraphForWord(starts, 59)).toBe(2)
    expect(paragraphForWord(starts, 80)).toBe(4)
  })
})

describe('chapterForWord', () => {
  const chapters = [
    { id: 'ch-0', title: 'Intro', startWord: 0 },
    { id: 'ch-1', title: 'Dev', startWord: 30 },
    { id: 'ch-2', title: 'Conclusion', startWord: 70 },
  ]

  it('retourne le bon chapitre', () => {
    expect(chapterForWord(chapters, 0)?.id).toBe('ch-0')
    expect(chapterForWord(chapters, 29)?.id).toBe('ch-0')
    expect(chapterForWord(chapters, 30)?.id).toBe('ch-1')
    expect(chapterForWord(chapters, 70)?.id).toBe('ch-2')
  })
})

describe('computeProgress', () => {
  it('calcule correctement', () => {
    expect(computeProgress(0, 100)).toBe(0)
    expect(computeProgress(50, 100)).toBe(0.5)
    expect(computeProgress(100, 100)).toBe(1)
    expect(computeProgress(200, 100)).toBe(1) // clamped
  })

  it('retourne 0 pour un document vide', () => {
    expect(computeProgress(0, 0)).toBe(0)
  })
})
