/**
 * Hook pour enregistrer automatiquement les sessions de lecture.
 * Suit le temps actif (hors pauses) et les mots lus.
 */
import { useCallback, useRef } from 'react'
import type { ID, ReadingMode } from '../types'
import type { PlaybackStatus } from './usePlayback'
import { saveSession } from '../services/stats'

export interface SessionRecorderOptions {
  documentId?: ID
  mode: ReadingMode
}

export function useSessionRecorder(opts: SessionRecorderOptions) {
  const startTime = useRef<number | null>(null)
  const totalActiveMs = useRef(0)
  const lastResumeTime = useRef<number | null>(null)
  const startWord = useRef<number | null>(null)
  const lastWord = useRef<number>(0)
  const peakWpm = useRef(0)
  const prevStatus = useRef<PlaybackStatus>('idle')

  /** Appelé à chaque changement de status du playback. */
  const onStatusChange = useCallback(
    (status: PlaybackStatus) => {
      const now = Date.now()
      const prev = prevStatus.current
      prevStatus.current = status

      if (status === 'playing' && prev === 'idle') {
        // Début d'une nouvelle session
        startTime.current = now
        totalActiveMs.current = 0
        lastResumeTime.current = now
      } else if (status === 'playing' && prev === 'paused') {
        // Reprise après pause
        lastResumeTime.current = now
      } else if (status === 'paused' && prev === 'playing') {
        // Pause : comptabiliser le temps actif
        if (lastResumeTime.current) {
          totalActiveMs.current += now - lastResumeTime.current
          lastResumeTime.current = null
        }
      } else if (status === 'idle' && (prev === 'playing' || prev === 'paused')) {
        // Arrêt : finaliser et sauvegarder
        if (lastResumeTime.current) {
          totalActiveMs.current += now - lastResumeTime.current
          lastResumeTime.current = null
        }
        void finishSession()
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [opts.documentId, opts.mode],
  )

  /** Appelé à chaque tick pour suivre la position. */
  const onTick = useCallback((globalIndex: number, currentWpm?: number) => {
    if (startWord.current === null) {
      startWord.current = globalIndex
    }
    lastWord.current = globalIndex
    if (currentWpm && currentWpm > peakWpm.current) {
      peakWpm.current = currentWpm
    }
  }, [])

  const finishSession = async () => {
    const durationSec = Math.round(totalActiveMs.current / 1000)
    if (durationSec < 5) return // ignorer les sessions très courtes

    const wordsRead = startWord.current !== null
      ? Math.max(0, lastWord.current - startWord.current)
      : 0

    if (wordsRead < 5) return

    const avgWpm = durationSec > 0 ? Math.round(wordsRead / (durationSec / 60)) : 0

    await saveSession({
      documentId: opts.documentId,
      mode: opts.mode,
      durationSec,
      wordsRead,
      startWord: startWord.current ?? 0,
      endWord: lastWord.current,
      avgWpm,
      peakWpm: peakWpm.current > 0 ? peakWpm.current : undefined,
    })

    // Reset
    startTime.current = null
    totalActiveMs.current = 0
    lastResumeTime.current = null
    startWord.current = null
    lastWord.current = 0
    peakWpm.current = 0
  }

  return { onStatusChange, onTick }
}
