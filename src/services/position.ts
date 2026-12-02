/**
 * Service de gestion de la position de lecture.
 *
 * La position est stockée dans la table `positions` de la base IndexedDB
 * (index unique sur `documentId`). Chaque document a au plus une entrée.
 */
import { db } from './db'
import type { ID, ReadingPosition, Chapter, PageRange } from '../types'

/* ------------------------------------------------------------------ */
/* CRUD position                                                       */
/* ------------------------------------------------------------------ */

/** Charge la position pour un document, ou `undefined` s'il n'y en a pas encore. */
export async function getPosition(documentId: ID): Promise<ReadingPosition | undefined> {
  return db.positions.where('documentId').equals(documentId).first()
}

/** Crée ou met à jour la position d'un document. */
export async function savePosition(
  documentId: ID,
  wordIndex: number,
  chapterId?: string,
): Promise<void> {
  const existing = await getPosition(documentId)
  const now = Date.now()

  if (existing) {
    await db.positions.update(existing.id!, {
      wordIndex,
      chapterId,
      updatedAt: now,
    })
  } else {
    await db.positions.add({
      documentId,
      wordIndex,
      chapterId,
      bookmarks: [],
      highlights: [],
      updatedAt: now,
    })
  }

  // Met à jour la progression dénormalisée sur le document
  const doc = await db.documents.get(documentId)
  if (doc && doc.wordCount > 0) {
    const progress = Math.min(1, wordIndex / doc.wordCount)
    const status = progress >= 0.98 ? 'finished' : progress > 0 ? 'reading' : doc.status
    await db.documents.update(documentId, { progress, status, updatedAt: now })
  }
}

/** Marque le document comme ouvert (met à jour `lastOpenedAt`). */
export async function markOpened(documentId: ID): Promise<void> {
  await db.documents.update(documentId, { lastOpenedAt: Date.now() })
}

/* ------------------------------------------------------------------ */
/* Helpers de navigation                                               */
/* ------------------------------------------------------------------ */

/** Trouve le numéro de page (0-based) qui contient le mot `wordIndex`. */
export function pageForWord(pages: PageRange[], wordIndex: number): number {
  for (let i = 0; i < pages.length; i++) {
    if (wordIndex < pages[i].endWord) return i
  }
  return pages.length - 1
}

/** Trouve le numéro de paragraphe (0-based) qui contient le mot `wordIndex`. */
export function paragraphForWord(paragraphStarts: number[], wordIndex: number): number {
  for (let i = paragraphStarts.length - 1; i >= 0; i--) {
    if (wordIndex >= paragraphStarts[i]) return i
  }
  return 0
}

/** Trouve le chapitre courant pour le mot `wordIndex`. */
export function chapterForWord(chapters: Chapter[], wordIndex: number): Chapter | undefined {
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (wordIndex >= chapters[i].startWord) return chapters[i]
  }
  return chapters[0]
}

/** Trouve le premier mot de la page suivante, ou `undefined` si c'est la dernière. */
export function nextPageStart(pages: PageRange[], currentPage: number): number | undefined {
  if (currentPage + 1 < pages.length) return pages[currentPage + 1].startWord
  return undefined
}

/** Trouve le premier mot de la page précédente, ou `undefined` si c'est la première. */
export function prevPageStart(pages: PageRange[], currentPage: number): number | undefined {
  if (currentPage > 0) return pages[currentPage - 1].startWord
  return undefined
}

/** Calcule la progression (0..1) à partir du wordIndex et du wordCount. */
export function computeProgress(wordIndex: number, wordCount: number): number {
  if (wordCount <= 0) return 0
  return Math.min(1, wordIndex / wordCount)
}
