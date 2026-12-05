/**
 * Service Flashcards — génération, SM-2, CRUD, export.
 *
 * SM-2 (SuperMemo 2) :
 *   - quality 0–2 : échec → reset intervalle, repetitions = 0
 *   - quality 3   : correct difficile
 *   - quality 4   : correct
 *   - quality 5   : parfait
 *   - EF' = EF + (0.1 − (5−q) × (0.08 + (5−q) × 0.02))  (min 1.3)
 *   - interval : rep 1 → 1j, rep 2 → 6j, puis × EF
 */
import { db } from './db'
import type { Flashcard, ID } from '../types/types'
import { splitSentences, extractKeywords } from './summarize'

/* ================================================================== */
/*  SM-2                                                               */
/* ================================================================== */

export interface SM2Result {
  easeFactor: number
  interval: number
  repetitions: number
  nextReview: string
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function addDays(dateISO: string, days: number): string {
  const d = new Date(dateISO)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Calcule les nouveaux paramètres SM-2 après une révision.
 * @param quality  0–5 (0 = blackout, 5 = parfait)
 */
export function sm2(
  quality: number,
  prevEF: number,
  prevInterval: number,
  prevReps: number,
): SM2Result {
  const q = Math.max(0, Math.min(5, Math.round(quality)))
  let ef = prevEF
  let interval: number
  let reps: number

  if (q < 3) {
    // Échec — recommencer
    reps = 0
    interval = 1
  } else {
    reps = prevReps + 1
    if (reps === 1) {
      interval = 1
    } else if (reps === 2) {
      interval = 6
    } else {
      interval = Math.round(prevInterval * ef)
    }
  }

  // Mise à jour du facteur de facilité
  ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  ef = Math.max(1.3, ef)

  return {
    easeFactor: parseFloat(ef.toFixed(2)),
    interval,
    repetitions: reps,
    nextReview: addDays(todayISO(), interval),
  }
}

/* ================================================================== */
/*  Génération automatique de flashcards à trous                       */
/* ================================================================== */

/**
 * Génère des flashcards à trous à partir d'un texte.
 * Pour chaque phrase importante, remplace un mot-clé par « ___ ».
 */
export function generateClozeCards(
  text: string,
  documentId?: ID,
): Omit<Flashcard, 'id'>[] {
  const sentences = splitSentences(text)
  const keywords = new Set(extractKeywords(text, 30))
  const cards: Omit<Flashcard, 'id'>[] = []
  const today = todayISO()

  for (const sentence of sentences) {
    // Trouver les mots-clés dans la phrase
    const words = sentence.split(/\s+/)
    const keywordsInSentence = words.filter((w) => {
      const clean = w.replace(/[.,;:!?'"()«»]/g, '').toLowerCase()
      return keywords.has(clean) && clean.length > 3
    })

    if (keywordsInSentence.length === 0) continue

    // Prendre le premier mot-clé trouvé
    const target = keywordsInSentence[0]
    const targetClean = target.replace(/[.,;:!?'"()«»]/g, '')

    // Créer le texte à trous
    const front = sentence.replace(
      new RegExp(`\\b${escapeRegex(targetClean)}\\b`, 'i'),
      '______',
    )

    if (front === sentence) continue // le remplacement n'a pas fonctionné

    cards.push({
      documentId,
      front,
      back: targetClean,
      tags: [],
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      nextReview: today,
      totalReviews: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
  }

  // Limiter à ~20 cartes par document
  return cards.slice(0, 20)
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/* ================================================================== */
/*  CRUD                                                               */
/* ================================================================== */

export async function saveCard(card: Omit<Flashcard, 'id'>): Promise<number> {
  return (await db.flashcards.add(card as Flashcard)) as number
}

export async function saveCards(cards: Omit<Flashcard, 'id'>[]): Promise<void> {
  await db.flashcards.bulkAdd(cards as Flashcard[])
}

export async function updateCard(id: ID, updates: Partial<Flashcard>): Promise<void> {
  await db.flashcards.update(id, { ...updates, updatedAt: Date.now() })
}

export async function deleteCard(id: ID): Promise<void> {
  await db.flashcards.delete(id)
}

export async function getCardsByDocument(documentId: ID): Promise<Flashcard[]> {
  return db.flashcards.where('documentId').equals(documentId).toArray()
}

export async function getAllCards(): Promise<Flashcard[]> {
  return db.flashcards.toArray()
}

/** Cartes à réviser aujourd'hui (nextReview ≤ aujourd'hui). */
export async function getDueCards(): Promise<Flashcard[]> {
  const today = todayISO()
  return db.flashcards
    .where('nextReview')
    .belowOrEqual(today)
    .toArray()
}

/** Nombre de cartes à réviser aujourd'hui. */
export async function getDueCount(): Promise<number> {
  const today = todayISO()
  return db.flashcards.where('nextReview').belowOrEqual(today).count()
}

/** Applique la réponse SM-2 et met à jour la carte. */
export async function reviewCard(id: ID, quality: number): Promise<SM2Result> {
  const card = await db.flashcards.get(id)
  if (!card) throw new Error(`Flashcard ${id} introuvable`)

  const result = sm2(quality, card.easeFactor, card.interval, card.repetitions)

  await db.flashcards.update(id, {
    easeFactor: result.easeFactor,
    interval: result.interval,
    repetitions: result.repetitions,
    nextReview: result.nextReview,
    totalReviews: card.totalReviews + 1,
    updatedAt: Date.now(),
  })

  return result
}

/* ================================================================== */
/*  Export                                                             */
/* ================================================================== */

/** Export CSV compatible Anki (front;back;tags). */
export function exportCSV(cards: Flashcard[]): string {
  const header = 'front;back;tags'
  const rows = cards.map((c) => {
    const front = c.front.replace(/"/g, '""')
    const back = c.back.replace(/"/g, '""')
    const tags = c.tags.join(' ')
    return `"${front}";"${back}";"${tags}"`
  })
  return [header, ...rows].join('\n')
}

/** Export JSON. */
export function exportJSON(cards: Flashcard[]): string {
  const data = cards.map((c) => ({
    front: c.front,
    back: c.back,
    tags: c.tags,
    easeFactor: c.easeFactor,
    interval: c.interval,
    repetitions: c.repetitions,
    nextReview: c.nextReview,
  }))
  return JSON.stringify(data, null, 2)
}

/** Déclenche le téléchargement d'un fichier texte. */
export function downloadFile(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
