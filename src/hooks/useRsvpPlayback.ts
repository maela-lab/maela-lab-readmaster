/**
 * Hook moteur RSVP (Rapid Serial Visual Presentation).
 *
 * Affiche les mots par groupes (1, 2, 3 ou N mots à la fois),
 * avec smart pacing et navigation par phrase.
 *
 * L'ORP (Optimal Recognition Point) est calculé pour chaque mot :
 * c'est la lettre sur laquelle l'œil doit se fixer, environ au tiers
 * du mot (technique issue de la recherche en lecture rapide).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { pacingMultiplier } from './usePlayback'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type RsvpStatus = 'idle' | 'playing' | 'paused'

export interface RsvpFlash {
  /** Les mots affichés dans ce flash. */
  words: string[]
  /** Index global du premier mot du flash. */
  globalStart: number
  /** Pour chaque mot, l'index de la lettre ORP (0-based). */
  orpIndices: number[]
}

export interface RsvpState {
  status: RsvpStatus
  /** Flash courant (null si idle sans flash). */
  flash: RsvpFlash | null
  /** Index du flash courant dans la liste des flashs. */
  flashIndex: number
  /** Nombre total de flashs. */
  totalFlashes: number
}

export interface RsvpActions {
  play: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  /** Revenir à la phrase précédente. */
  prevSentence: () => void
  /** Avancer à la phrase suivante. */
  nextSentence: () => void
}

export interface RsvpOptions {
  wpm: number
  wordsPerFlash: number
  smartPacing: boolean
  /** Si fourni, les flashs suivent les chunks au lieu du découpage fixe. */
  chunks?: import('../services/chunking').Chunk[]
  onEnd?: () => void
  onTick?: (globalIndex: number) => void
}

/* ------------------------------------------------------------------ */
/* ORP : Optimal Recognition Point                                     */
/* ------------------------------------------------------------------ */

/**
 * Calcule l'index de la lettre de fixation optimale (ORP).
 * Règle empirique issue de Spritz / RSVP research :
 * - 1 lettre → 0
 * - 2-5 lettres → 1 (2e lettre)
 * - 6-9 lettres → 2 (3e lettre)
 * - 10-13 lettres → 3
 * - 14+ lettres → 4
 */
export function optimalRecognitionPoint(word: string): number {
  const len = word.length
  if (len <= 1) return 0
  if (len <= 5) return 1
  if (len <= 9) return 2
  if (len <= 13) return 3
  return 4
}

/* ------------------------------------------------------------------ */
/* Découpage en flashs                                                 */
/* ------------------------------------------------------------------ */

export interface FlashEntry {
  words: string[]
  globalStart: number
}

/**
 * Découpe un tableau de mots en groupes de N (flashs).
 * Le dernier groupe peut avoir moins de N mots.
 */
export function buildFlashes(
  words: string[],
  globalOffset: number,
  wordsPerFlash: number,
): FlashEntry[] {
  if (words.length === 0) return []
  const n = Math.max(1, wordsPerFlash)
  const flashes: FlashEntry[] = []
  for (let i = 0; i < words.length; i += n) {
    flashes.push({
      words: words.slice(i, i + n),
      globalStart: globalOffset + i,
    })
  }
  return flashes
}

/**
 * Découpe les mots en flashs à partir de chunks (blocs de sens).
 * Chaque chunk devient un flash.
 */
export function buildFlashesFromChunks(
  words: string[],
  globalOffset: number,
  chunks: import('../services/chunking').Chunk[],
): FlashEntry[] {
  if (words.length === 0 || chunks.length === 0) return []
  return chunks.map((c) => ({
    words: words.slice(c.start, c.start + c.length),
    globalStart: globalOffset + c.start,
  }))
}

/* ------------------------------------------------------------------ */
/* Navigation par phrase                                               */
/* ------------------------------------------------------------------ */

/** Caractères de fin de phrase. */
const SENTENCE_END_RE = /[.!?…]$/

/**
 * Trouve les indices de début de chaque phrase dans le tableau de mots.
 * Une phrase commence après un mot terminant par . ! ? …
 */
export function findSentenceStarts(words: string[]): number[] {
  const starts = [0] // la première phrase commence au mot 0
  for (let i = 0; i < words.length - 1; i++) {
    if (SENTENCE_END_RE.test(words[i])) {
      starts.push(i + 1)
    }
  }
  return starts
}

/* ------------------------------------------------------------------ */
/* Délai par flash                                                     */
/* ------------------------------------------------------------------ */

/**
 * Calcule le délai total d'un flash (groupe de mots).
 * Chaque mot contribue son temps de base, et le smart pacing
 * s'applique au dernier mot du groupe (celui qui porte la ponctuation).
 */
function flashDelay(flashWords: string[], wpm: number, smartPacing: boolean): number {
  const baseMs = 60_000 / wpm
  const n = flashWords.length
  if (!smartPacing) return baseMs * n

  // Temps de base pour tous les mots
  let total = baseMs * (n - 1)
  // Le dernier mot porte le multiplicateur de ponctuation
  const lastWord = flashWords[n - 1]
  total += baseMs * pacingMultiplier(lastWord)
  // Bonus pour les mots longs dans le groupe
  for (let i = 0; i < n - 1; i++) {
    if (flashWords[i].length >= 10) {
      total += baseMs * 0.2 // petit supplément
    }
  }
  return total
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

export function useRsvpPlayback(
  words: string[],
  globalOffset: number,
  options: RsvpOptions,
): [RsvpState, RsvpActions] {
  const [status, setStatus] = useState<RsvpStatus>('idle')
  const [flashIndex, setFlashIndex] = useState(0)

  // Refs
  const statusRef = useRef(status)
  statusRef.current = status
  const flashIndexRef = useRef(flashIndex)
  flashIndexRef.current = flashIndex
  const wordsRef = useRef(words)
  wordsRef.current = words
  const optionsRef = useRef(options)
  optionsRef.current = options
  const globalOffsetRef = useRef(globalOffset)
  globalOffsetRef.current = globalOffset
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Flashs précalculés
  const flashesRef = useRef<FlashEntry[]>([])
  const sentenceStartsRef = useRef<number[]>([0])

  // Recalculer les flashs quand les mots, wordsPerFlash ou chunks changent
  useEffect(() => {
    flashesRef.current = options.chunks
      ? buildFlashesFromChunks(words, globalOffset, options.chunks)
      : buildFlashes(words, globalOffset, options.wordsPerFlash)
    sentenceStartsRef.current = findSentenceStarts(words)
    setFlashIndex(0)
    setStatus('idle')
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [words, globalOffset, options.wordsPerFlash, options.chunks])

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleNext = useCallback(() => {
    if (statusRef.current !== 'playing') return

    const idx = flashIndexRef.current
    const flashes = flashesRef.current
    const opts = optionsRef.current

    if (idx >= flashes.length) {
      setStatus('idle')
      opts.onEnd?.()
      return
    }

    const flash = flashes[idx]
    opts.onTick?.(flash.globalStart)

    const delay = flashDelay(flash.words, opts.wpm, opts.smartPacing)
    timerRef.current = setTimeout(() => {
      if (statusRef.current !== 'playing') return
      const next = flashIndexRef.current + 1
      setFlashIndex(next)
      flashIndexRef.current = next
      scheduleNext()
    }, delay)
  }, [])

  const play = useCallback(() => {
    if (flashesRef.current.length === 0) return
    clearTimer()
    setStatus('playing')
    statusRef.current = 'playing'
    scheduleNext()
  }, [clearTimer, scheduleNext])

  const pause = useCallback(() => {
    clearTimer()
    setStatus('paused')
    statusRef.current = 'paused'
  }, [clearTimer])

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return
    setStatus('playing')
    statusRef.current = 'playing'
    scheduleNext()
  }, [scheduleNext])

  const stop = useCallback(() => {
    clearTimer()
    setStatus('idle')
    statusRef.current = 'idle'
    setFlashIndex(0)
    flashIndexRef.current = 0
  }, [clearTimer])

  const prevSentence = useCallback(() => {
    const flashes = flashesRef.current
    if (flashes.length === 0) return

    const currentFlash = flashes[flashIndexRef.current] ?? flashes[flashes.length - 1]
    const currentWordIdx = currentFlash.globalStart - globalOffsetRef.current
    const starts = sentenceStartsRef.current

    // Trouver la phrase courante
    let sentIdx = 0
    for (let i = starts.length - 1; i >= 0; i--) {
      if (starts[i] <= currentWordIdx) {
        sentIdx = i
        break
      }
    }

    // Si on est au milieu de la phrase, revenir au début ; sinon, phrase précédente
    const targetWord = sentIdx > 0 && starts[sentIdx] === currentWordIdx
      ? starts[sentIdx - 1]
      : starts[sentIdx]

    // Trouver le flash correspondant
    const opts = optionsRef.current
    const targetFlash = Math.floor(targetWord / Math.max(1, opts.wordsPerFlash))
    const clamped = Math.max(0, Math.min(targetFlash, flashes.length - 1))

    clearTimer()
    setFlashIndex(clamped)
    flashIndexRef.current = clamped

    if (statusRef.current === 'playing') {
      scheduleNext()
    }
  }, [clearTimer, scheduleNext])

  const nextSentence = useCallback(() => {
    const flashes = flashesRef.current
    if (flashes.length === 0) return

    const currentFlash = flashes[flashIndexRef.current] ?? flashes[flashes.length - 1]
    const currentWordIdx = currentFlash.globalStart - globalOffsetRef.current
    const starts = sentenceStartsRef.current

    // Trouver la phrase suivante
    let targetWord = currentWordIdx
    for (const s of starts) {
      if (s > currentWordIdx) {
        targetWord = s
        break
      }
    }

    const opts = optionsRef.current
    const targetFlash = Math.floor(targetWord / Math.max(1, opts.wordsPerFlash))
    const clamped = Math.max(0, Math.min(targetFlash, flashes.length - 1))

    clearTimer()
    setFlashIndex(clamped)
    flashIndexRef.current = clamped

    if (statusRef.current === 'playing') {
      scheduleNext()
    }
  }, [clearTimer, scheduleNext])

  // Nettoyage
  useEffect(() => {
    return () => clearTimer()
  }, [clearTimer])

  // Construire le flash courant avec ORP
  const flashes = flashesRef.current
  const currentFlash: RsvpFlash | null =
    flashes.length > 0 && flashIndex < flashes.length
      ? {
          words: flashes[flashIndex].words,
          globalStart: flashes[flashIndex].globalStart,
          orpIndices: flashes[flashIndex].words.map(optimalRecognitionPoint),
        }
      : null

  const state: RsvpState = {
    status,
    flash: currentFlash,
    flashIndex,
    totalFlashes: flashes.length,
  }

  return [state, { play, pause, resume, stop, prevSentence, nextSentence }]
}
