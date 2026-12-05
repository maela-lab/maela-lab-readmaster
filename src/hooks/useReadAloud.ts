/**
 * Hook « Je lis et l'app me suit » — Reconnaissance vocale + alignement.
 *
 * Utilise la Web Speech API (SpeechRecognition) pour écouter l'utilisateur
 * lire à voix haute, puis aligne les mots reconnus avec le texte du document
 * via un algorithme de distance de Levenshtein tolérant.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

/* ------------------------------------------------------------------ */
/* SpeechRecognition types (non standard, préfixé webkit)              */
/* ------------------------------------------------------------------ */

interface SpeechRecognitionInstance extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: any) => void) | null
  onend: (() => void) | null
  onerror: ((event: any) => void) | null
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type WordStatus = 'pending' | 'correct' | 'incorrect' | 'skipped'

export interface ReadAloudWord {
  /** Index du mot dans le texte (page). */
  index: number
  /** Mot original du texte. */
  expected: string
  /** Mot prononcé par l'utilisateur (vide si omis). */
  spoken: string
  /** Statut du mot. */
  status: WordStatus
}

export interface ReadAloudStats {
  /** Mots par minute oral. */
  oralWpm: number
  /** Précision (% de mots corrects). */
  accuracy: number
  /** Nombre de mots corrects. */
  correct: number
  /** Nombre de mots incorrects. */
  incorrect: number
  /** Nombre de mots omis. */
  skipped: number
  /** Nombre total de mots traités (hors pending). */
  processed: number
  /** Nombre de pauses longues (> 3s). */
  longPauses: number
  /** Durée totale en secondes. */
  elapsedSeconds: number
}

export interface ReadAloudState {
  /** Statut de la session. */
  status: 'idle' | 'listening' | 'paused' | 'finished' | 'unsupported'
  /** Mots avec leur statut d'alignement. */
  words: ReadAloudWord[]
  /** Index du prochain mot attendu. */
  cursor: number
  /** Statistiques temps réel. */
  stats: ReadAloudStats
  /** Dernière transcription intermédiaire (pour affichage). */
  interimText: string
}

export interface ReadAloudActions {
  start: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  reset: () => void
}

/* ------------------------------------------------------------------ */
/* Utilitaires d'alignement                                            */
/* ------------------------------------------------------------------ */

/** Normalise un mot pour la comparaison (minuscule, sans ponctuation). */
function normalize(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // supprimer les accents
    .replace(/[^a-z0-9]/g, '') // supprimer la ponctuation
}

/** Distance de Levenshtein entre deux chaînes. */
function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  // Optimisation : tableau 1D
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  let curr = new Array<number>(n + 1)

  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(
        prev[j] + 1, // suppression
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost, // substitution
      )
    }
    ;[prev, curr] = [curr, prev]
  }
  return prev[n]
}

/** Vérifie si un mot parlé correspond au mot attendu (tolérant). */
function isMatch(spoken: string, expected: string): boolean {
  const s = normalize(spoken)
  const e = normalize(expected)
  if (s === e) return true
  if (s.length === 0 || e.length === 0) return false
  // Tolérance : distance ≤ 30 % de la longueur du plus long
  const maxLen = Math.max(s.length, e.length)
  const dist = levenshtein(s, e)
  return dist / maxLen <= 0.3
}

/**
 * Aligne les mots reconnus avec le texte attendu à partir du curseur.
 *
 * L'algorithme avance le curseur de manière gloutonne :
 * pour chaque mot reconnu, il cherche le meilleur match dans une fenêtre
 * de LOOK_AHEAD mots devant le curseur. Les mots sautés sont marqués « skipped ».
 */
const LOOK_AHEAD = 5

function alignWords(
  spokenWords: string[],
  expectedWords: ReadAloudWord[],
  cursor: number,
): { updatedWords: ReadAloudWord[]; newCursor: number } {
  const updated = [...expectedWords]
  let pos = cursor

  for (const spoken of spokenWords) {
    if (pos >= updated.length) break

    // Chercher le meilleur match dans la fenêtre
    let bestIdx = -1
    let bestDist = Infinity
    const windowEnd = Math.min(pos + LOOK_AHEAD, updated.length)

    for (let i = pos; i < windowEnd; i++) {
      if (updated[i].status !== 'pending') continue
      const dist = levenshtein(normalize(spoken), normalize(updated[i].expected))
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }

    if (bestIdx >= 0 && isMatch(spoken, updated[bestIdx].expected)) {
      // Marquer les mots sautés entre pos et bestIdx
      for (let i = pos; i < bestIdx; i++) {
        if (updated[i].status === 'pending') {
          updated[i] = { ...updated[i], status: 'skipped', spoken: '' }
        }
      }
      // Marquer le mot comme correct
      updated[bestIdx] = { ...updated[bestIdx], status: 'correct', spoken }
      pos = bestIdx + 1
    } else {
      // Pas de bon match : marquer le mot courant comme incorrect
      if (pos < updated.length && updated[pos].status === 'pending') {
        updated[pos] = { ...updated[pos], status: 'incorrect', spoken }
        pos++
      }
    }
  }

  return { updatedWords: updated, newCursor: pos }
}

/* ------------------------------------------------------------------ */
/* Détection de la compatibilité du navigateur                         */
/* ------------------------------------------------------------------ */

function getSpeechRecognition(): (new () => SpeechRecognitionInstance) | null {
  const w = window as any
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognition() !== null
}

/* ------------------------------------------------------------------ */
/* Hook principal                                                      */
/* ------------------------------------------------------------------ */

const EMPTY_STATS: ReadAloudStats = {
  oralWpm: 0,
  accuracy: 0,
  correct: 0,
  incorrect: 0,
  skipped: 0,
  processed: 0,
  longPauses: 0,
  elapsedSeconds: 0,
}

export function useReadAloud(pageWords: string[]): [ReadAloudState, ReadAloudActions] {
  const [status, setStatus] = useState<ReadAloudState['status']>(
    isSpeechRecognitionSupported() ? 'idle' : 'unsupported',
  )
  const [words, setWords] = useState<ReadAloudWord[]>([])
  const [cursor, setCursor] = useState(0)
  const [stats, setStats] = useState<ReadAloudStats>(EMPTY_STATS)
  const [interimText, setInterimText] = useState('')

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const startTimeRef = useRef(0)
  const lastSpeechTimeRef = useRef(0)
  const longPausesRef = useRef(0)
  const shouldRestartRef = useRef(false)
  const wordsRef = useRef(words)
  const cursorRef = useRef(cursor)

  // Synchroniser les refs
  wordsRef.current = words
  cursorRef.current = cursor

  // Initialiser les mots quand la page change
  useEffect(() => {
    setWords(
      pageWords.map((w, i) => ({
        index: i,
        expected: w,
        spoken: '',
        status: 'pending' as WordStatus,
      })),
    )
    setCursor(0)
    setStats(EMPTY_STATS)
    setInterimText('')
  }, [pageWords])

  // Calculer les stats
  const updateStats = useCallback((currentWords: ReadAloudWord[]) => {
    const processed = currentWords.filter((w) => w.status !== 'pending')
    const correct = processed.filter((w) => w.status === 'correct').length
    const incorrect = processed.filter((w) => w.status === 'incorrect').length
    const skipped = processed.filter((w) => w.status === 'skipped').length
    const totalProcessed = processed.length
    const elapsed = startTimeRef.current > 0 ? (Date.now() - startTimeRef.current) / 1000 : 0
    const oralWpm = elapsed > 0 ? Math.round((correct / elapsed) * 60) : 0
    const accuracy = totalProcessed > 0 ? Math.round((correct / totalProcessed) * 100) : 0

    setStats({
      oralWpm,
      accuracy,
      correct,
      incorrect,
      skipped,
      processed: totalProcessed,
      longPauses: longPausesRef.current,
      elapsedSeconds: Math.round(elapsed),
    })
  }, [])

  // Créer et configurer le recognition
  const createRecognition = useCallback(() => {
    const SRClass = getSpeechRecognition()
    if (!SRClass) return null

    const recognition = new SRClass()
    recognition.lang = 'fr-FR'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const now = Date.now()

      // Détecter les pauses longues (> 3s)
      if (lastSpeechTimeRef.current > 0 && now - lastSpeechTimeRef.current > 3000) {
        longPausesRef.current++
      }
      lastSpeechTimeRef.current = now

      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = result[0].transcript.trim()
        if (result.isFinal) {
          finalTranscript += text + ' '
        } else {
          interimTranscript += text
        }
      }

      setInterimText(interimTranscript)

      if (finalTranscript.trim()) {
        const spokenWords = finalTranscript.trim().split(/\s+/)
        const { updatedWords, newCursor } = alignWords(
          spokenWords,
          wordsRef.current,
          cursorRef.current,
        )
        setWords(updatedWords)
        setCursor(newCursor)
        updateStats(updatedWords)

        // Vérifier si on a fini
        if (newCursor >= wordsRef.current.length) {
          shouldRestartRef.current = false
          recognition.stop()
          setStatus('finished')
        }
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // Ignorer les erreurs « no-speech » (l'utilisateur n'a pas parlé)
      if (event.error === 'no-speech' || event.error === 'aborted') return
      console.warn('[ReadAloud] SpeechRecognition error:', event.error)
    }

    recognition.onend = () => {
      // Redémarrage automatique si la session est active
      if (shouldRestartRef.current) {
        try {
          recognition.start()
        } catch {
          // Ignorer si déjà démarré
        }
      }
    }

    return recognition
  }, [updateStats])

  const start = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setStatus('unsupported')
      return
    }

    // Réinitialiser
    const initWords = pageWords.map((w, i) => ({
      index: i,
      expected: w,
      spoken: '',
      status: 'pending' as WordStatus,
    }))
    setWords(initWords)
    wordsRef.current = initWords
    setCursor(0)
    cursorRef.current = 0
    setStats(EMPTY_STATS)
    setInterimText('')
    longPausesRef.current = 0
    startTimeRef.current = Date.now()
    lastSpeechTimeRef.current = 0
    shouldRestartRef.current = true

    // Créer le recognition
    const recognition = createRecognition()
    if (!recognition) return

    recognitionRef.current = recognition
    setStatus('listening')

    try {
      recognition.start()
    } catch {
      // Ignorer
    }
  }, [pageWords, createRecognition])

  const pause = useCallback(() => {
    shouldRestartRef.current = false
    recognitionRef.current?.stop()
    setStatus('paused')
  }, [])

  const resume = useCallback(() => {
    shouldRestartRef.current = true
    setStatus('listening')
    try {
      recognitionRef.current?.start()
    } catch {
      // Recréer si nécessaire
      const recognition = createRecognition()
      if (recognition) {
        recognitionRef.current = recognition
        recognition.start()
      }
    }
  }, [createRecognition])

  const stop = useCallback(() => {
    shouldRestartRef.current = false
    recognitionRef.current?.stop()
    recognitionRef.current = null

    // Marquer les mots restants comme non traités et calculer les stats finales
    const finalWords = wordsRef.current
    updateStats(finalWords)
    setStatus('finished')
  }, [updateStats])

  const reset = useCallback(() => {
    shouldRestartRef.current = false
    recognitionRef.current?.stop()
    recognitionRef.current = null

    setWords(
      pageWords.map((w, i) => ({
        index: i,
        expected: w,
        spoken: '',
        status: 'pending' as WordStatus,
      })),
    )
    setCursor(0)
    setStats(EMPTY_STATS)
    setInterimText('')
    longPausesRef.current = 0
    startTimeRef.current = 0
    setStatus('idle')
  }, [pageWords])

  // Cleanup au démontage
  useEffect(() => {
    return () => {
      shouldRestartRef.current = false
      recognitionRef.current?.stop()
      recognitionRef.current = null
    }
  }, [])

  return [
    { status, words, cursor, stats, interimText },
    { start, pause, resume, stop, reset },
  ]
}
