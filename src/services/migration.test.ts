import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'

it('migre les documents de l’étape 1 (v1 → v2) en recalculant les champs dérivés', async () => {
  // base telle que livrée à l'étape 1
  const v1 = new Dexie('readmaster')
  v1.version(1).stores({
    documents: '++id, title, status, favorite, addedAt, updatedAt, lastOpenedAt, *tags',
    positions: '++id, &documentId, updatedAt',
    sessions: '++id, kind, documentId, startedAt, exercise',
    settings: 'id',
  })
  const content = 'Le chat dort. Il fait beau.\n\nMarie rit beaucoup. Le feu brûle.'
  await v1.table('documents').add({ title: 'Ancien', format: 'paste', language: 'fr', content, wordCount: 12, charCount: content.length, chapters: [], tags: [], status: 'new', favorite: false, progress: 0.5, addedAt: 1, updatedAt: 1 })
  v1.close()

  const { db } = await import('./db')
  const [doc] = await db.documents.toArray()
  expect(doc.title).toBe('Ancien')
  expect(doc.progress).toBe(0.5) // données existantes préservées
  expect(doc.paragraphStarts).toEqual([0, 6])
  expect(doc.pages).toEqual([{ startWord: 0, endWord: 12 }])
  expect(doc.readability.level).toMatch(/easy/)
  expect(doc.estimatedMinutes).toBeGreaterThan(0)
})
