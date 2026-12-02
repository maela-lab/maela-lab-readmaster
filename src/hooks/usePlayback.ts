/**
 * Hook moteur de lecture guidée.
 *
 * Il fait avancer un curseur mot par mot dans un tableau de tokens,
 * à la vitesse choisie (WPM), avec smart pacing sur la ponctuation.
 *
 * Il ne connaît ni le document ni la page ; il reçoit juste un tableau
 * de mots et un offset de départ (index global du premier mot du tableau).
 * Le composant parent (ReaderPage) lui fournit les mots de la page courante.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type PlaybackStatus = 'idle' | 'playing' | 'paused'

export interface PlaybackState {
  /** État du moteur. */
  status: PlaybackStatus
  /** Index local dans le tableau de mots (0-based). */
  localIndex: number
  /** Index global du mot courant (offset + localIndex). */
  globalIndex: number
}

export interface PlaybackActions {
  /** Démarre la lecture depuis localIndex courant. */
  play: () => void
  /** Met en pause. */
  pause: () => void
  /** Reprend après une pause. */
  resume: () => void
  /** Arrête et remet le curseur au début. */
  stop: () => void
  /** Place le curseur sur un mot donné (index local). */
  seekLocal: (localIndex: number) => void
}

export interface PlaybackOptions {
  /** Mots par minute. */
  wpm: number
  /** Active le smart pacing (pause plus longue sur la ponctuation). */
  smartPacing: boolean
  /** Appelé quand le curseur atteint la fin du tableau de mots. */
  onEnd?: () => void
  /** Appelé à chaque avancée du curseur (index global). */
  onTick?: (globalIndex: number) => void
}

/* ------------------------------------------------------------------ */
/* Smart pacing : calcul du délai par mot                              */
/* ------------------------------------------------------------------ */

/** Caractères terminant une phrase. */
const SENTENCE_END = /[.!?…»")\]]/
/** Caractères de pause intra-phrase. */
const MID_PAUSE = /[,;:–—(«"[\]]/

/**
 * Retourne un multiplicateur de délai pour le smart pacing.
 * - Fin de phrase (. ! ? …) : ×2.0
 * - Pause intra-phrase (, ; : — etc.) : ×1.4
 * - Mot long (≥10 caractères) : ×1.2
 * - Sinon : ×1.0
 */
export function pacingMultiplier(word: string): number {
  const last = word[word.length - 1]
  if (SENTENCE_END.test(last)) return 2.0
  if (MID_PAUSE.test(last)) return 1.4
  if (word.length >= 10) return 1.2
  return 1.0
}

/** Calcule le délai en ms pour un mot donné. */
function wordDelay(word: string, wpm: number, smartPacing: boolean): number {
  const baseMs = 60_000 / wpm
  return smartPacing ? baseMs * pacingMultiplier(word) : baseMs
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

export function usePlayback(
  words: string[],
  globalOffset: number,
  options: PlaybackOptions,
): [PlaybackState, PlaybackActions] {
  const [status, setStatus] = useState<PlaybackStatus>('idle')
  const [localIndex, setLocalIndex] = useState(0)

  // Refs pour accéder aux valeurs à jour dans le timer
  const statusRef = useRef(status)
  statusRef.current = status
  const localIndexRef = useRef(localIndex)
  localIndexRef.current = localIndex
  const wordsRef = useRef(words)
  wordsRef.current = words
  const optionsRef = useRef(options)
  optionsRef.current = options
  const globalOffsetRef = useRef(globalOffset)
  globalOffsetRef.current = globalOffset

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Reset quand les mots changent (changement de page)
  useEffect(() => {
    setLocalIndex(0)
    setStatus('idle')
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [words])

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // Fonction récursive qui programme le prochain mot
  const scheduleNext = useCallback(() => {
    if (statusRef.current !== 'playing') return

    const idx = localIndexRef.current
    const w = wordsRef.current
    const opts = optionsRef.current

    if (idx >= w.length) {
      // Fin de la page
      setStatus('idle')
      opts.onEnd?.()
      return
    }

    opts.onTick?.(globalOffsetRef.current + idx)

    const delay = wordDelay(w[idx], opts.wpm, opts.smartPacing)
    timerRef.current = setTimeout(() => {
      if (statusRef.current !== 'playing') return
      const next = localIndexRef.current + 1
      setLocalIndex(next)
      localIndexRef.current = next
      scheduleNext()
    }, delay)
  }, [])

  const play = useCallback(() => {
    if (wordsRef.current.length === 0) return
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
    setLocalIndex(0)
    localIndexRef.current = 0
  }, [clearTimer])

  const seekLocal = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(idx, wordsRef.current.length - 1))
      setLocalIndex(clamped)
      localIndexRef.current = clamped
      // Si on est en lecture, relancer le timer depuis la nouvelle position
      if (statusRef.current === 'playing') {
        clearTimer()
        scheduleNext()
      }
    },
    [clearTimer, scheduleNext],
  )

  // Nettoyage au démontage
  useEffect(() => {
    return () => clearTimer()
  }, [clearTimer])

  const state: PlaybackState = {
    status,
    localIndex,
    globalIndex: globalOffset + localIndex,
  }

  return [state, { play, pause, resume, stop, seekLocal }]
}
