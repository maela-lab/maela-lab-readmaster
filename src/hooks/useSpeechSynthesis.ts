/**
 * Hook de synthèse vocale pour ReadMaster.
 *
 * Stratégie :
 * - Découpe le texte en phrases pour éviter les coupures Chrome sur textes longs.
 * - Utilise l'événement `boundary` de SpeechSynthesis pour surligner le mot courant.
 * - En secours (navigateurs sans boundary), estime la position par interpolation temporelle.
 * - Contrôles : play, pause, resume, stop, seek par mot.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

export type TtsStatus = 'idle' | 'speaking' | 'paused'

export interface TtsOptions {
  /** Voix à utiliser (nom). Si vide, première voix française disponible. */
  voiceName?: string
  /** Vitesse 0.5–3.0 (défaut 1) */
  rate: number
  /** Volume 0–1 (défaut 1) */
  volume: number
  /** Callback à chaque mot prononcé (index global du mot). */
  onWord?: (globalIndex: number) => void
  /** Callback à la fin de la lecture. */
  onEnd?: () => void
}

export interface TtsControls {
  speak: (startWordIndex?: number) => void
  pause: () => void
  resume: () => void
  stop: () => void
  seekWord: (globalIndex: number) => void
}

export interface TtsState {
  status: TtsStatus
  currentWordIndex: number
  voices: SpeechSynthesisVoice[]
}

/* ------------------------------------------------------------------ */
/* Découpe en phrases                                                  */
/* ------------------------------------------------------------------ */

interface SentenceSpan {
  text: string
  /** Index du premier mot dans le tableau global `words`. */
  startWord: number
  /** Nombre de mots dans cette phrase. */
  wordCount: number
}

function splitIntoSentences(words: string[], globalOffset: number): SentenceSpan[] {
  const sentences: SentenceSpan[] = []
  let start = 0

  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    // Fin de phrase si le mot se termine par . ! ? … ou guillemets après ponctuation
    const isEnd = /[.!?…»"]\s*$/.test(w) || /[.!?…]\s*[»"')\]]*$/.test(w)

    if (isEnd || i === words.length - 1) {
      const slice = words.slice(start, i + 1)
      sentences.push({
        text: slice.join(' '),
        startWord: globalOffset + start,
        wordCount: slice.length,
      })
      start = i + 1
    }
  }

  return sentences
}

/* ------------------------------------------------------------------ */
/* Hook principal                                                      */
/* ------------------------------------------------------------------ */

export function useSpeechSynthesis(
  words: string[],
  globalOffset: number,
  options: TtsOptions,
): [TtsState, TtsControls] {
  const [status, setStatus] = useState<TtsStatus>('idle')
  const [currentWordIndex, setCurrentWordIndex] = useState(-1)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  const synth = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null)
  const sentencesRef = useRef<SentenceSpan[]>([])
  const sentenceIdxRef = useRef(0)
  const optionsRef = useRef(options)
  optionsRef.current = options
  const wordsRef = useRef(words)
  wordsRef.current = words
  const globalOffsetRef = useRef(globalOffset)
  globalOffsetRef.current = globalOffset
  const stoppedRef = useRef(false)

  // Fallback timer pour navigateurs sans boundary
  const fallbackTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Charger les voix
  useEffect(() => {
    const s = synth.current
    if (!s) return

    const loadVoices = () => {
      const all = s.getVoices()
      // Filtrer voix françaises
      const fr = all.filter((v) => v.lang.startsWith('fr'))
      setVoices(fr.length > 0 ? fr : all)
    }

    loadVoices()
    s.addEventListener('voiceschanged', loadVoices)
    return () => s.removeEventListener('voiceschanged', loadVoices)
  }, [])

  // Cleanup
  useEffect(() => {
    return () => {
      synth.current?.cancel()
      clearFallback()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearFallback = () => {
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current)
      fallbackTimerRef.current = null
    }
  }

  /** Trouver la voix à utiliser. */
  const getVoice = useCallback((): SpeechSynthesisVoice | null => {
    const all = synth.current?.getVoices() ?? []
    const name = optionsRef.current.voiceName
    if (name) {
      const match = all.find((v) => v.name === name)
      if (match) return match
    }
    // Première voix fr
    const fr = all.find((v) => v.lang.startsWith('fr'))
    return fr ?? all[0] ?? null
  }, [])

  /** Prononcer une phrase et enchaîner avec la suivante. */
  const speakSentence = useCallback(
    (idx: number) => {
      const s = synth.current
      if (!s || stoppedRef.current) return

      const sentences = sentencesRef.current
      if (idx >= sentences.length) {
        // Fin de toutes les phrases
        setStatus('idle')
        setCurrentWordIndex(-1)
        optionsRef.current.onEnd?.()
        return
      }

      sentenceIdxRef.current = idx
      const sentence = sentences[idx]
      const utt = new SpeechSynthesisUtterance(sentence.text)
      const voice = getVoice()
      if (voice) utt.voice = voice
      utt.rate = optionsRef.current.rate
      utt.volume = optionsRef.current.volume
      utt.lang = 'fr-FR'

      let boundaryFired = false

      // Boundary event: surligner le mot prononcé
      utt.onboundary = (e) => {
        if (e.name !== 'word') return
        boundaryFired = true

        // Trouver quel mot correspond au charIndex
        const charIdx = e.charIndex
        let charCount = 0
        for (let w = 0; w < sentence.wordCount; w++) {
          const wordText = wordsRef.current[sentence.startWord - globalOffsetRef.current + w] ?? ''
          if (charCount >= charIdx) {
            const globalIdx = sentence.startWord + w
            setCurrentWordIndex(globalIdx)
            optionsRef.current.onWord?.(globalIdx)
            break
          }
          charCount += wordText.length + 1 // +1 pour l'espace
        }
      }

      // Fallback : estimer la position par interpolation temporelle
      utt.onstart = () => {
        // On attend un peu pour voir si boundary se déclenche
        setTimeout(() => {
          if (!boundaryFired && !stoppedRef.current && status !== 'idle') {
            startFallbackTimer(sentence)
          }
        }, 200)
      }

      utt.onend = () => {
        clearFallback()
        if (!stoppedRef.current) {
          speakSentence(idx + 1)
        }
      }

      utt.onerror = (e) => {
        clearFallback()
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          console.warn('TTS error:', e.error)
        }
        // On essaie quand même la phrase suivante
        if (!stoppedRef.current && e.error !== 'canceled') {
          speakSentence(idx + 1)
        }
      }

      s.speak(utt)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getVoice],
  )

  /** Timer de secours : estime la position du mot en cours. */
  const startFallbackTimer = (sentence: SentenceSpan) => {
    clearFallback()
    const totalChars = sentence.text.length
    const rate = optionsRef.current.rate
    // Estimation : ~15 caractères/seconde au rate 1 pour le français
    const charsPerSec = 15 * rate
    const startTime = Date.now()
    let lastWordIdx = 0

    // Surligner le premier mot immédiatement
    setCurrentWordIndex(sentence.startWord)
    optionsRef.current.onWord?.(sentence.startWord)

    fallbackTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000
      const estimatedCharPos = elapsed * charsPerSec

      // Trouver quel mot correspond à cette position
      let charCount = 0
      for (let w = 0; w < sentence.wordCount; w++) {
        const wordText = wordsRef.current[sentence.startWord - globalOffsetRef.current + w] ?? ''
        charCount += wordText.length + 1
        if (charCount > estimatedCharPos) {
          if (w !== lastWordIdx) {
            lastWordIdx = w
            const globalIdx = sentence.startWord + w
            setCurrentWordIndex(globalIdx)
            optionsRef.current.onWord?.(globalIdx)
          }
          break
        }
      }

      // Arrêter si on dépasse
      if (estimatedCharPos > totalChars * 1.2) {
        clearFallback()
      }
    }, 80)
  }

  /* ------------------------------------------------------------------ */
  /* Contrôles                                                           */
  /* ------------------------------------------------------------------ */

  const speak = useCallback(
    (startWordIndex = 0) => {
      const s = synth.current
      if (!s) return

      s.cancel()
      clearFallback()
      stoppedRef.current = false

      // Découper en phrases
      const allSentences = splitIntoSentences(wordsRef.current, globalOffsetRef.current)
      sentencesRef.current = allSentences

      // Trouver la phrase de départ
      const globalStart = globalOffsetRef.current + startWordIndex
      let startIdx = 0
      for (let i = 0; i < allSentences.length; i++) {
        if (allSentences[i].startWord + allSentences[i].wordCount > globalStart) {
          startIdx = i
          break
        }
      }

      setStatus('speaking')
      setCurrentWordIndex(globalStart)
      speakSentence(startIdx)
    },
    [speakSentence],
  )

  const pause = useCallback(() => {
    synth.current?.pause()
    clearFallback()
    setStatus('paused')
  }, [])

  const resume = useCallback(() => {
    synth.current?.resume()
    setStatus('speaking')
  }, [])

  const stop = useCallback(() => {
    stoppedRef.current = true
    synth.current?.cancel()
    clearFallback()
    setStatus('idle')
    setCurrentWordIndex(-1)
  }, [])

  const seekWord = useCallback(
    (globalIndex: number) => {
      // Arrêter, puis reprendre à partir de ce mot
      const s = synth.current
      if (!s) return

      s.cancel()
      clearFallback()
      stoppedRef.current = false

      const localIndex = globalIndex - globalOffsetRef.current
      if (localIndex < 0 || localIndex >= wordsRef.current.length) return

      const allSentences = splitIntoSentences(wordsRef.current, globalOffsetRef.current)
      sentencesRef.current = allSentences

      let startIdx = 0
      for (let i = 0; i < allSentences.length; i++) {
        if (allSentences[i].startWord + allSentences[i].wordCount > globalIndex) {
          startIdx = i
          break
        }
      }

      setStatus('speaking')
      setCurrentWordIndex(globalIndex)
      speakSentence(startIdx)
    },
    [speakSentence],
  )

  return [
    { status, currentWordIndex, voices },
    { speak, pause, resume, stop, seekWord },
  ]
}
