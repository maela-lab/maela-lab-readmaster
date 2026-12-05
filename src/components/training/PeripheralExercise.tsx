/**
 * Exercice Vision Périphérique : colonnes de mots de largeur croissante,
 * l'utilisateur fixe le centre et identifie les mots latéraux.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  PERIPHERAL_LEVELS,
  generatePeripheralWords,
  saveVisualResult,
  getBestLevel,
  getExerciseHistory,
  type PeripheralLevel,
} from '../../services/visualExercises'
import type { VisualExerciseResult } from '../../types/types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

type Phase = 'ready' | 'showing' | 'quiz' | 'done'

export default function PeripheralExercise() {
  const [level, setLevel] = useState(1)
  const [phase, setPhase] = useState<Phase>('ready')
  const [rows, setRows] = useState<string[][]>([])
  const [quizRow, setQuizRow] = useState(0)
  const [quizCol, setQuizCol] = useState(0) // colonne à deviner (0-based dans la row)
  const [choices, setChoices] = useState<string[]>([])
  const [correctCount, setCorrectCount] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [history, setHistory] = useState<VisualExerciseResult[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const startTimeRef = useRef(0)

  const currentLevel = PERIPHERAL_LEVELS[Math.min(level, PERIPHERAL_LEVELS.length) - 1]

  useEffect(() => {
    void getBestLevel('peripheral').then(l => setLevel(Math.min(l, PERIPHERAL_LEVELS.length)))
    void getExerciseHistory('peripheral').then(setHistory)
  }, [])

  const generateQuiz = useCallback((rowData: string[][], lvl: PeripheralLevel) => {
    // Choisir une ligne et une colonne latérale aléatoire
    const rowIdx = Math.floor(Math.random() * rowData.length)
    const totalCols = lvl.columns * 2 + 1
    const centerCol = lvl.columns
    // Choisir une colonne != centre
    let colIdx = centerCol
    while (colIdx === centerCol) {
      colIdx = Math.floor(Math.random() * totalCols)
    }
    const correctWord = rowData[rowIdx][colIdx]
    // Générer des distracteurs
    const otherWords = rowData.flatMap(r => r).filter(w => w !== correctWord)
    const shuffled = [...new Set(otherWords)].sort(() => Math.random() - 0.5).slice(0, 3)
    const allChoices = [correctWord, ...shuffled].sort(() => Math.random() - 0.5)

    setQuizRow(rowIdx)
    setQuizCol(colIdx)
    setChoices(allChoices)
  }, [])

  const handleStart = () => {
    const rowData = generatePeripheralWords(currentLevel)
    setRows(rowData)
    setCorrectCount(0)
    setTotalQuestions(0)
    setFeedback(null)
    setPhase('showing')
    startTimeRef.current = Date.now()

    setTimeout(() => {
      generateQuiz(rowData, currentLevel)
      setPhase('quiz')
    }, currentLevel.displayMs)
  }

  const handleAnswer = async (chosen: string) => {
    const correct = chosen === rows[quizRow][quizCol]
    const newCorrect = correctCount + (correct ? 1 : 0)
    const newTotal = totalQuestions + 1
    setCorrectCount(newCorrect)
    setTotalQuestions(newTotal)
    setFeedback(correct ? 'correct' : 'wrong')

    setTimeout(async () => {
      setFeedback(null)
      if (newTotal >= 4) {
        // Session terminée (4 questions)
        const scorePercent = Math.round((newCorrect / newTotal) * 100)
        const timeSec = parseFloat(((Date.now() - startTimeRef.current) / 1000).toFixed(1))
        await saveVisualResult('peripheral', level, scorePercent, timeSec, {
          correct: newCorrect,
          total: newTotal,
        })
        const hist = await getExerciseHistory('peripheral')
        setHistory(hist)
        setPhase('done')
      } else {
        // Afficher à nouveau les mots puis poser une question
        const rowData = generatePeripheralWords(currentLevel)
        setRows(rowData)
        setPhase('showing')
        setTimeout(() => {
          generateQuiz(rowData, currentLevel)
          setPhase('quiz')
        }, currentLevel.displayMs)
      }
    }, 800)
  }

  const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Sélecteur de niveau */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Niveau :</span>
        {PERIPHERAL_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => { setLevel(l.level); setPhase('ready') }}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              l.level === level
                ? 'bg-blue-600 text-white shadow'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      <div className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
        <strong>{currentLevel.label}</strong> — {currentLevel.columns * 2 + 1} colonnes, {currentLevel.rows} lignes, {currentLevel.displayMs}ms
      </div>

      {/* Zone principale */}
      <div className="flex min-h-[280px] items-center justify-center rounded-2xl bg-white p-6 shadow dark:bg-gray-800">
        {phase === 'ready' && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Fixez le mot central et essayez de lire les mots en périphérie.
            </p>
            <button
              onClick={handleStart}
              className="rounded-xl bg-blue-600 px-8 py-3 font-semibold text-white shadow-lg transition hover:bg-blue-700 active:scale-95"
            >
              Démarrer
            </button>
          </div>
        )}

        {phase === 'showing' && (
          <div className="w-full space-y-1 font-mono text-sm">
            {rows.map((row, ri) => {
              const center = Math.floor(row.length / 2)
              return (
                <div key={ri} className="flex items-center justify-center gap-4">
                  {row.map((word, ci) => (
                    <span
                      key={ci}
                      className={`inline-block text-center ${
                        ci === center
                          ? 'font-bold text-blue-600 dark:text-blue-400'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                      style={{ minWidth: `${currentLevel.colWidthCh}ch` }}
                    >
                      {word}
                    </span>
                  ))}
                </div>
              )
            })}
            <p className="mt-4 text-center text-xs text-gray-400">👁 Fixez le centre…</p>
          </div>
        )}

        {phase === 'quiz' && (
          <div className="w-full space-y-4 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Quel mot était en <strong>{quizCol < Math.floor(rows[0]?.length / 2) ? 'gauche' : 'droite'}</strong>, ligne {quizRow + 1} ?
            </p>
            {feedback && (
              <p className={`text-lg font-bold ${feedback === 'correct' ? 'text-green-600' : 'text-red-500'}`}>
                {feedback === 'correct' ? '✓ Correct !' : `✗ Raté — c’était « ${rows[quizRow][quizCol]} »`}
              </p>
            )}
            {!feedback && (
              <div className="flex flex-wrap justify-center gap-3">
                {choices.map((c) => (
                  <button
                    key={c}
                    onClick={() => void handleAnswer(c)}
                    className="rounded-lg bg-blue-100 px-5 py-2 font-medium text-blue-800 transition hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-900/60"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-400">{totalQuestions + 1}/4</p>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-4 text-center">
            <p className="text-lg font-bold text-gray-800 dark:text-gray-100">Session terminée !</p>
            <p className="text-4xl font-bold text-blue-600">{scorePercent}%</p>
            <p className="text-sm text-gray-500">
              {correctCount}/{totalQuestions} correct{correctCount > 1 ? 's' : ''} — Niveau {level}
            </p>
            <button
              onClick={handleStart}
              className="rounded-xl bg-blue-600 px-6 py-2 font-semibold text-white transition hover:bg-blue-700"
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
          className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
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
                <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="Score" />
                <Line type="monotone" dataKey="niveau" stroke="#6366f1" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 2 }} name="Niveau" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
