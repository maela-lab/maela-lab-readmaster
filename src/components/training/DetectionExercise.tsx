/**
 * Exercice Détection Rapide : trouver un mot cible dans un texte en temps limité.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DETECTION_LEVELS,
  generateDetectionChallenge,
  saveVisualResult,
  getBestLevel,
  getExerciseHistory,
  type DetectionLevel,
  type DetectionChallenge,
} from '../../services/visualExercises'
import type { VisualExerciseResult } from '../../types/types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

type Phase = 'ready' | 'playing' | 'done'

export default function DetectionExercise() {
  const [level, setLevel] = useState(1)
  const [phase, setPhase] = useState<Phase>('ready')
  const [challenge, setChallenge] = useState<DetectionChallenge | null>(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [found, setFound] = useState<Set<number>>(() => new Set())
  const [wrongClicks, setWrongClicks] = useState(0)
  const [history, setHistory] = useState<VisualExerciseResult[]>([])
  const [showHistory, setShowHistory] = useState(false)

  const timerRef = useRef(0)
  const startTimeRef = useRef(0)

  const currentLevel = DETECTION_LEVELS[Math.min(level, DETECTION_LEVELS.length) - 1]

  useEffect(() => {
    void getBestLevel('detection').then(l => setLevel(Math.min(l, DETECTION_LEVELS.length)))
    void getExerciseHistory('detection').then(setHistory)
  }, [])

  useEffect(() => () => clearInterval(timerRef.current), [])

  const finishSession = useCallback(async (
    lvl: DetectionLevel,
    ch: DetectionChallenge,
    foundSet: Set<number>,
    wrong: number,
  ) => {
    clearInterval(timerRef.current)
    const foundCount = foundSet.size
    const totalTargets = ch.targetIndices.length
    const scorePercent = Math.round(
      (Math.max(0, foundCount - wrong * 0.5) / totalTargets) * 100
    )
    const timeSec = parseFloat(((Date.now() - startTimeRef.current) / 1000).toFixed(1))
    await saveVisualResult('detection', lvl.level, Math.max(0, scorePercent), timeSec, {
      found: foundCount,
      targets: totalTargets,
      wrong,
    })
    const hist = await getExerciseHistory('detection')
    setHistory(hist)
    setPhase('done')
  }, [])

  const handleStart = () => {
    const ch = generateDetectionChallenge(currentLevel)
    setChallenge(ch)
    setFound(new Set())
    setWrongClicks(0)
    setTimeLeft(currentLevel.timeLimitSec)
    setPhase('playing')
    startTimeRef.current = Date.now()

    clearInterval(timerRef.current)
    timerRef.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Temps écoulé
          clearInterval(timerRef.current)
          // Finish is handled below via effect
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Vérifier si temps écoulé ou si tous les mots trouvés
  useEffect(() => {
    if (phase !== 'playing' || !challenge) return
    if (timeLeft <= 0) {
      void finishSession(currentLevel, challenge, found, wrongClicks)
    } else if (found.size >= challenge.targetIndices.length) {
      void finishSession(currentLevel, challenge, found, wrongClicks)
    }
  }, [timeLeft, found, phase, challenge, currentLevel, wrongClicks, finishSession])

  const handleWordClick = (index: number) => {
    if (phase !== 'playing' || !challenge) return
    if (found.has(index)) return

    if (challenge.targetIndices.includes(index)) {
      setFound(prev => new Set(prev).add(index))
    } else {
      setWrongClicks(w => w + 1)
    }
  }

  const scorePercent = challenge
    ? Math.round((Math.max(0, found.size - wrongClicks * 0.5) / challenge.targetIndices.length) * 100)
    : 0

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Sélecteur de niveau */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Niveau :</span>
        {DETECTION_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => { setLevel(l.level); setPhase('ready') }}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              l.level === level
                ? 'bg-orange-600 text-white shadow'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      <div className="rounded-lg bg-orange-50 px-4 py-2 text-sm text-orange-800 dark:bg-orange-900/30 dark:text-orange-300">
        <strong>{currentLevel.label}</strong> — {currentLevel.targetCount} cible{currentLevel.targetCount > 1 ? 's' : ''}, {currentLevel.timeLimitSec}s
      </div>

      {/* Barre info */}
      {phase === 'playing' && challenge && (
        <div className="flex items-center justify-between">
          <div className="text-sm">
            Cherchez :{' '}
            {challenge.targets.map((t, i) => (
              <span key={i} className="mx-1 rounded bg-orange-200 px-2 py-0.5 font-bold text-orange-800 dark:bg-orange-900/50 dark:text-orange-300">
                {t}
              </span>
            ))}
          </div>
          <div className={`font-mono text-lg font-bold tabular-nums ${timeLeft <= 5 ? 'text-red-500 animate-pulse' : 'text-gray-700 dark:text-gray-300'}`}>
            {timeLeft}s
          </div>
        </div>
      )}

      {/* Zone principale */}
      <div className="flex min-h-[220px] items-center justify-center rounded-2xl bg-white p-6 shadow dark:bg-gray-800">
        {phase === 'ready' && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Trouvez le mot cible le plus vite possible dans le texte.
            </p>
            <button
              onClick={handleStart}
              className="rounded-xl bg-orange-600 px-8 py-3 font-semibold text-white shadow-lg transition hover:bg-orange-700 active:scale-95"
            >
              Démarrer
            </button>
          </div>
        )}

        {phase === 'playing' && challenge && (
          <div className="leading-relaxed select-none">
            {challenge.words.map((word, i) => {
              const isTarget = challenge.targetIndices.includes(i)
              const isFound = found.has(i)
              return (
                <span
                  key={i}
                  onClick={() => handleWordClick(i)}
                  className={`cursor-pointer rounded px-0.5 transition ${
                    isFound
                      ? 'bg-green-300 font-bold text-green-900 dark:bg-green-700 dark:text-green-100'
                      : isTarget
                        ? 'hover:bg-orange-100 dark:hover:bg-orange-900/30'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {word}{' '}
                </span>
              )
            })}
          </div>
        )}

        {phase === 'done' && challenge && (
          <div className="space-y-4 text-center">
            <p className="text-lg font-bold text-gray-800 dark:text-gray-100">
              {found.size >= challenge.targetIndices.length ? 'Toutes les cibles trouvées !' : 'Temps écoulé !'}
            </p>
            <p className="text-4xl font-bold text-orange-600">{Math.max(0, scorePercent)}%</p>
            <p className="text-sm text-gray-500">
              {found.size}/{challenge.targetIndices.length} trouvé{found.size > 1 ? 's' : ''} — {wrongClicks} faux clic{wrongClicks !== 1 ? 's' : ''}
            </p>
            <button
              onClick={handleStart}
              className="rounded-xl bg-orange-600 px-6 py-2 font-semibold text-white transition hover:bg-orange-700"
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
          className="text-sm font-medium text-orange-600 hover:underline dark:text-orange-400"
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
                <Line type="monotone" dataKey="score" stroke="#f97316" strokeWidth={2} dot={{ r: 3 }} name="Score" />
                <Line type="monotone" dataKey="niveau" stroke="#6366f1" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 2 }} name="Niveau" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
