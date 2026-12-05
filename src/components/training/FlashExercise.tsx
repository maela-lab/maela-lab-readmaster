/**
 * Exercice Flash : des mots ou groupes apparaissent brièvement,
 * l'utilisateur doit saisir ce qu'il a vu.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FLASH_LEVELS,
  generateFlashItems,
  saveVisualResult,
  getBestLevel,
  getExerciseHistory,
} from '../../services/visualExercises'
import type { VisualExerciseResult } from '../../types/types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

type Phase = 'ready' | 'showing' | 'input' | 'result' | 'done'

const ROUNDS_PER_SESSION = 5

export default function FlashExercise() {
  const [level, setLevel] = useState(1)
  const [phase, setPhase] = useState<Phase>('ready')
  const [currentItems, setCurrentItems] = useState<string[]>([])
  const [userInput, setUserInput] = useState('')
  const [round, setRound] = useState(0)
  const [score, setScore] = useState(0)
  const [roundResults, setRoundResults] = useState<{ items: string[]; input: string; correct: boolean }[]>([])
  const [history, setHistory] = useState<VisualExerciseResult[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const startTimeRef = useRef(0)

  const currentLevel = FLASH_LEVELS[Math.min(level, FLASH_LEVELS.length) - 1]

  // Charger le meilleur niveau au montage
  useEffect(() => {
    void getBestLevel('flash').then((l) => setLevel(Math.min(l, FLASH_LEVELS.length)))
    void getExerciseHistory('flash').then(setHistory)
  }, [])

  const startRound = useCallback(() => {
    const items = generateFlashItems(currentLevel)
    setCurrentItems(items)
    setUserInput('')
    setPhase('showing')
    setTimeout(() => {
      setPhase('input')
      setTimeout(() => inputRef.current?.focus(), 50)
    }, currentLevel.displayMs)
  }, [currentLevel])

  const handleStart = () => {
    setRound(0)
    setScore(0)
    setRoundResults([])
    startTimeRef.current = Date.now()
    startRound()
  }

  const handleSubmit = async () => {
    const expected = currentItems.map(w => w.toLowerCase().trim())
    const given = userInput.toLowerCase().trim()
    // Vérifier si l'utilisateur a tapé tous les mots (séparés par virgule ou espace)
    const givenParts = given.split(/[,\s]+/).filter(Boolean)
    const correct = expected.every(e =>
      givenParts.some(g => e.includes(g) || g.includes(e))
    )

    const newResults = [...roundResults, { items: currentItems, input: userInput, correct }]
    setRoundResults(newResults)
    if (correct) setScore(s => s + 1)

    const nextRound = round + 1
    setRound(nextRound)

    if (nextRound >= ROUNDS_PER_SESSION) {
      // Session terminée
      const finalScore = (correct ? score + 1 : score)
      const scorePercent = Math.round((finalScore / ROUNDS_PER_SESSION) * 100)
      const timeSec = parseFloat(((Date.now() - startTimeRef.current) / 1000).toFixed(1))
      await saveVisualResult('flash', level, scorePercent, timeSec, {
        rounds: ROUNDS_PER_SESSION,
        correct: finalScore,
      })
      const hist = await getExerciseHistory('flash')
      setHistory(hist)
      setPhase('done')
    } else {
      setPhase('result')
      setTimeout(() => startRound(), 1200)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void handleSubmit()
  }

  const scorePercent = Math.round((score / Math.max(round, 1)) * 100)

  return (
    <div className="mx-auto max-w-lg space-y-6">
      {/* Sélecteur de niveau */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Niveau :</span>
        {FLASH_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => { setLevel(l.level); setPhase('ready') }}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              l.level === level
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      {/* Info niveau */}
      <div className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
        <strong>{currentLevel.label}</strong> — {currentLevel.itemCount} élément{currentLevel.itemCount > 1 ? 's' : ''}, {currentLevel.displayMs}ms
      </div>

      {/* Zone principale */}
      <div className="flex min-h-[200px] items-center justify-center rounded-2xl bg-white p-8 shadow dark:bg-gray-800">
        {phase === 'ready' && (
          <button
            onClick={handleStart}
            className="rounded-xl bg-emerald-600 px-8 py-3 font-semibold text-white shadow-lg transition hover:bg-emerald-700 active:scale-95"
          >
            Démarrer
          </button>
        )}

        {phase === 'showing' && (
          <div className="text-center">
            <p className="text-3xl font-bold text-gray-800 dark:text-gray-100">
              {currentItems.join('  •  ')}
            </p>
          </div>
        )}

        {phase === 'input' && (
          <div className="w-full space-y-4 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Qu'avez-vous vu ? ({round + 1}/{ROUNDS_PER_SESSION})
            </p>
            <input
              ref={inputRef}
              type="text"
              value={userInput}
              onChange={e => setUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tapez le(s) mot(s)…"
              className="w-full rounded-xl border-2 border-emerald-300 bg-transparent px-4 py-3 text-center text-lg outline-none focus:border-emerald-500 dark:border-emerald-600 dark:focus:border-emerald-400"
              autoComplete="off"
            />
            <button
              onClick={() => void handleSubmit()}
              className="rounded-lg bg-emerald-600 px-6 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Valider
            </button>
          </div>
        )}

        {phase === 'result' && roundResults.length > 0 && (
          <div className="text-center">
            {roundResults[roundResults.length - 1].correct ? (
              <p className="text-2xl font-bold text-green-600">✓ Correct !</p>
            ) : (
              <div>
                <p className="text-xl font-bold text-red-500">✗ Raté</p>
                <p className="mt-1 text-sm text-gray-500">
                  Réponse : {roundResults[roundResults.length - 1].items.join(', ')}
                </p>
              </div>
            )}
          </div>
        )}

        {phase === 'done' && (
          <div className="w-full space-y-4 text-center">
            <p className="text-lg font-bold text-gray-800 dark:text-gray-100">Session terminée !</p>
            <p className="text-4xl font-bold text-emerald-600">{scorePercent}%</p>
            <p className="text-sm text-gray-500">
              {score}/{ROUNDS_PER_SESSION} correct{score > 1 ? 's' : ''} — Niveau {level}
            </p>
            {/* Détail des réponses */}
            <div className="space-y-1 text-left text-sm">
              {roundResults.map((r, i) => (
                <div key={i} className={`flex gap-2 rounded px-3 py-1 ${r.correct ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                  <span>{r.correct ? '✓' : '✗'}</span>
                  <span className="text-gray-700 dark:text-gray-300">{r.items.join(', ')}</span>
                  {!r.correct && <span className="text-gray-400">→ «{r.input}»</span>}
                </div>
              ))}
            </div>
            <button
              onClick={handleStart}
              className="rounded-xl bg-emerald-600 px-6 py-2 font-semibold text-white transition hover:bg-emerald-700"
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
          className="text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400"
        >
          {showHistory ? 'Masquer' : 'Afficher'} l'historique ({history.length})
        </button>
        {showHistory && history.length > 0 && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl bg-white p-4 shadow dark:bg-gray-800">
              <h4 className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Progression</h4>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={[...history].reverse().map((r, i) => ({ n: i + 1, score: r.score, niveau: r.level }))}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="n" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} unit="%" domain={[0, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Score" />
                  <Line type="monotone" dataKey="niveau" stroke="#6366f1" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 2 }} name="Niveau" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
