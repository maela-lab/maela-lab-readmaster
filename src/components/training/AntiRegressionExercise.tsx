/**
 * Exercice Anti-Régression : le texte lu s'estompe ou devient flou
 * pour entraîner l'œil à ne pas revenir en arrière.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ANTI_REGRESSION_LEVELS,
  getAntiRegressionText,
  saveVisualResult,
  getBestLevel,
  getExerciseHistory,
} from '../../services/visualExercises'
import type { VisualExerciseResult } from '../../types/types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

type Phase = 'ready' | 'playing' | 'quiz' | 'done'

/** Questions simples de compréhension (oui/non sur le contenu). */
const COMPREHENSION_QUESTIONS = [
  { q: 'Le texte mentionnait-il la nature ou des éléments naturels ?', keyword: /forêt|arbre|vent|soleil|mer|montagne|rivière|ciel|terre|pluie|nature/i },
  { q: 'Le texte parlait-il de nourriture ou de cuisine ?', keyword: /cuisine|fruit|légume|pain|fromage|café|croissant|gastronomie|repas|manger/i },
  { q: 'Le texte évoquait-il la science ou la technologie ?', keyword: /science|technologie|télescope|sonde|galaxie|astronomie|découverte|univers/i },
  { q: 'Le texte mentionnait-il des personnes ou des habitants ?', keyword: /habitant|enfant|promeneur|marchand|chef|cuisini/i },
]

export default function AntiRegressionExercise() {
  const [level, setLevel] = useState(1)
  const [phase, setPhase] = useState<Phase>('ready')
  const [words, setWords] = useState<string[]>([])
  const [currentWord, setCurrentWord] = useState(0)
  const [quizAnswers, setQuizAnswers] = useState<boolean[]>([])
  const [quizCorrect, setQuizCorrect] = useState<boolean[]>([])
  const [currentQ, setCurrentQ] = useState(0)
  const [fullText, setFullText] = useState('')
  const [history, setHistory] = useState<VisualExerciseResult[]>([])
  const [showHistory, setShowHistory] = useState(false)

  const intervalRef = useRef(0)
  const startTimeRef = useRef(0)

  const currentLevel = ANTI_REGRESSION_LEVELS[Math.min(level, ANTI_REGRESSION_LEVELS.length) - 1]

  useEffect(() => {
    void getBestLevel('anti-regression').then(l => setLevel(Math.min(l, ANTI_REGRESSION_LEVELS.length)))
    void getExerciseHistory('anti-regression').then(setHistory)
  }, [])

  useEffect(() => () => clearInterval(intervalRef.current), [])

  const handleStart = useCallback(() => {
    const { text, words: w } = getAntiRegressionText(currentLevel.wordCount)
    setWords(w)
    setFullText(text)
    setCurrentWord(0)
    setQuizAnswers([])
    setQuizCorrect([])
    setCurrentQ(0)
    setPhase('playing')
    startTimeRef.current = Date.now()

    const msPerWord = 60000 / currentLevel.wpm
    clearInterval(intervalRef.current)
    intervalRef.current = window.setInterval(() => {
      setCurrentWord(prev => {
        if (prev >= w.length - 1) {
          clearInterval(intervalRef.current)
          // On passe au quiz via un setTimeout pour éviter setState dans setState
          setTimeout(() => setPhase('quiz'), 300)
          return w.length - 1
        }
        return prev + 1
      })
    }, msPerWord)
  }, [currentLevel])

  const handleQuizAnswer = async (answer: boolean) => {
    const q = COMPREHENSION_QUESTIONS[currentQ]
    const isCorrect = answer === q.keyword.test(fullText)
    const newAnswers = [...quizAnswers, answer]
    const newCorrect = [...quizCorrect, isCorrect]
    setQuizAnswers(newAnswers)
    setQuizCorrect(newCorrect)

    const nextQ = currentQ + 1
    if (nextQ >= 3) {
      // 3 questions posées
      const correctCount = newCorrect.filter(Boolean).length
      const scorePercent = Math.round((correctCount / 3) * 100)
      const timeSec = parseFloat(((Date.now() - startTimeRef.current) / 1000).toFixed(1))
      await saveVisualResult('anti-regression', level, scorePercent, timeSec, {
        correct: correctCount,
        total: 3,
        wpm: currentLevel.wpm,
        maskMode: currentLevel.maskMode,
      })
      const hist = await getExerciseHistory('anti-regression')
      setHistory(hist)
      setPhase('done')
    } else {
      setCurrentQ(nextQ)
    }
  }

  const scorePercent = quizCorrect.length > 0
    ? Math.round((quizCorrect.filter(Boolean).length / quizCorrect.length) * 100)
    : 0

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Sélecteur de niveau */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Niveau :</span>
        {ANTI_REGRESSION_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => { setLevel(l.level); setPhase('ready'); clearInterval(intervalRef.current) }}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              l.level === level
                ? 'bg-purple-600 text-white shadow'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      <div className="rounded-lg bg-purple-50 px-4 py-2 text-sm text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
        <strong>{currentLevel.label}</strong> — {currentLevel.wpm} MPM,{' '}
        {currentLevel.maskMode === 'fade' ? 'estompage' : 'flou'},{' '}
        {currentLevel.wordCount} mots
      </div>

      {/* Zone principale */}
      <div className="flex min-h-[260px] items-center justify-center rounded-2xl bg-white p-6 shadow dark:bg-gray-800">
        {phase === 'ready' && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Lisez le texte qui défile. Les mots lus s'effacent — pas de retour en arrière !
            </p>
            <button
              onClick={handleStart}
              className="rounded-xl bg-purple-600 px-8 py-3 font-semibold text-white shadow-lg transition hover:bg-purple-700 active:scale-95"
            >
              Démarrer
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="w-full leading-relaxed">
            <div className="mb-2 flex items-center justify-between text-xs text-gray-400">
              <span>{currentWord + 1}/{words.length}</span>
              <span>{currentLevel.wpm} MPM</span>
            </div>
            <div className="max-h-[300px] overflow-y-auto text-lg">
              {words.map((word, i) => {
                const isCurrent = i === currentWord
                const isPast = i < currentWord
                const isFade = currentLevel.maskMode === 'fade'

                let className = 'transition-all duration-300 '
                if (isCurrent) {
                  className += 'font-bold text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30 rounded px-0.5'
                } else if (isPast) {
                  if (isFade) {
                    className += 'text-gray-300 dark:text-gray-600'
                  } else {
                    className += 'text-transparent'
                    // On utilise un style inline pour le blur
                  }
                } else {
                  className += 'text-gray-800 dark:text-gray-200'
                }

                return (
                  <span
                    key={i}
                    className={className}
                    style={
                      isPast && !isFade
                        ? { filter: 'blur(4px)', color: 'var(--tw-text-opacity, 1)' }
                        : undefined
                    }
                  >
                    {word}{' '}
                  </span>
                )
              })}
            </div>
            {/* Barre de progression */}
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
              <div
                className="h-full rounded-full bg-purple-500 transition-all"
                style={{ width: `${((currentWord + 1) / words.length) * 100}%` }}
              />
            </div>
          </div>
        )}

        {phase === 'quiz' && (
          <div className="w-full space-y-4 text-center">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Question {currentQ + 1}/3 — Vérification de compréhension
            </p>
            <p className="text-lg text-gray-800 dark:text-gray-100">
              {COMPREHENSION_QUESTIONS[currentQ].q}
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => void handleQuizAnswer(true)}
                className="rounded-lg bg-green-100 px-6 py-2 font-semibold text-green-800 transition hover:bg-green-200 dark:bg-green-900/40 dark:text-green-300"
              >
                Oui
              </button>
              <button
                onClick={() => void handleQuizAnswer(false)}
                className="rounded-lg bg-red-100 px-6 py-2 font-semibold text-red-800 transition hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300"
              >
                Non
              </button>
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-4 text-center">
            <p className="text-lg font-bold text-gray-800 dark:text-gray-100">Session terminée !</p>
            <p className="text-4xl font-bold text-purple-600">{scorePercent}%</p>
            <p className="text-sm text-gray-500">
              {quizCorrect.filter(Boolean).length}/3 — Niveau {level} ({currentLevel.wpm} MPM)
            </p>
            <button
              onClick={handleStart}
              className="rounded-xl bg-purple-600 px-6 py-2 font-semibold text-white transition hover:bg-purple-700"
            >
              Rejouer
            </button>
          </div>
        )}
      </div>

      {/* Historique */}
      <div>
        <button
          onClick={() => setShowHistory(v => !v)}
          className="text-sm font-medium text-purple-600 hover:underline dark:text-purple-400"
        >
          {showHistory ? 'Masquer' : 'Afficher'} l'historique ({history.length})
        </button>
        {showHistory && history.length > 0 && (
          <div className="mt-4 rounded-xl bg-white p-4 shadow dark:bg-gray-800">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={[...history].reverse().map((r, i) => ({ n: i + 1, score: r.score, niveau: r.level }))}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="n" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit="%" domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#9333ea" strokeWidth={2} dot={{ r: 3 }} name="Score" />
                <Line type="monotone" dataKey="niveau" stroke="#6366f1" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 2 }} name="Niveau" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
