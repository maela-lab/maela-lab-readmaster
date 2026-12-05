/**
 * Composant interactif Tables de Schulte.
 * L'utilisateur clique les nombres de 1 à N² en fixant le centre.
 * Chronomètre, erreurs, record, historique et courbe de progression.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { SchulteGridSize, SchulteResult } from '../../types/types'
import {
  generateGrid,
  getHistory,
  getRecord,
  saveResult,
} from '../../services/schulte'

/* ------------------------------------------------------------------ */
/*  Constantes                                                        */
/* ------------------------------------------------------------------ */

const GRID_SIZES: SchulteGridSize[] = [3, 4, 5, 6, 7]

type Phase = 'idle' | 'playing' | 'done'

/* ------------------------------------------------------------------ */
/*  Composant principal                                               */
/* ------------------------------------------------------------------ */

export default function SchulteTable() {
  /* --- état --- */
  const [gridSize, setGridSize] = useState<SchulteGridSize>(5)
  const [grid, setGrid] = useState<number[]>(() => generateGrid(5))
  const [phase, setPhase] = useState<Phase>('idle')
  const [nextExpected, setNextExpected] = useState(1)
  const [errors, setErrors] = useState(0)
  const [elapsed, setElapsed] = useState(0) // secondes (float)
  const [lastWrong, setLastWrong] = useState<number | null>(null) // index de la dernière cellule erronée
  const [clicked, setClicked] = useState<Set<number>>(() => new Set()) // valeurs cliquées correctement

  /* résultats */
  const [record, setRecord] = useState<SchulteResult | undefined>()
  const [history, setHistory] = useState<SchulteResult[]>([])
  const [showHistory, setShowHistory] = useState(false)

  /* timer */
  const startTimeRef = useRef(0)
  const rafRef = useRef(0)

  /* ---------------------------------------------------------------- */
  /*  Timer via requestAnimationFrame                                 */
  /* ---------------------------------------------------------------- */

  const tick = useCallback(() => {
    setElapsed((performance.now() - startTimeRef.current) / 1000)
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const startTimer = useCallback(() => {
    startTimeRef.current = performance.now()
    rafRef.current = requestAnimationFrame(tick)
  }, [tick])

  const stopTimer = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
  }, [])

  /* nettoyage */
  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  /* ---------------------------------------------------------------- */
  /*  Chargement record + historique                                  */
  /* ---------------------------------------------------------------- */

  const loadStats = useCallback(async (size: SchulteGridSize) => {
    const [rec, hist] = await Promise.all([getRecord(size), getHistory(size)])
    setRecord(rec)
    setHistory(hist)
  }, [])

  useEffect(() => {
    void loadStats(gridSize)
  }, [gridSize, loadStats])

  /* ---------------------------------------------------------------- */
  /*  Actions                                                         */
  /* ---------------------------------------------------------------- */

  const handleStart = () => {
    const newGrid = generateGrid(gridSize)
    setGrid(newGrid)
    setNextExpected(1)
    setErrors(0)
    setElapsed(0)
    setLastWrong(null)
    setClicked(new Set())
    setPhase('playing')
    startTimer()
  }

  const handleCellClick = async (value: number, _index: number) => {
    if (phase !== 'playing') return

    if (value === nextExpected) {
      /* bonne réponse */
      setLastWrong(null)
      setClicked((prev) => new Set(prev).add(value))
      const total = gridSize * gridSize
      if (value === total) {
        /* terminé ! */
        stopTimer()
        const finalTime = (performance.now() - startTimeRef.current) / 1000
        setElapsed(finalTime)
        setPhase('done')
        await saveResult(gridSize, parseFloat(finalTime.toFixed(2)), errors)
        await loadStats(gridSize)
      } else {
        setNextExpected(value + 1)
      }
    } else {
      /* erreur */
      setErrors((e) => e + 1)
      setLastWrong(value)
      setTimeout(() => setLastWrong(null), 400)
    }
  }

  const handleSizeChange = (size: SchulteGridSize) => {
    if (phase === 'playing') stopTimer()
    setGridSize(size)
    setGrid(generateGrid(size))
    setPhase('idle')
    setNextExpected(1)
    setErrors(0)
    setElapsed(0)
    setLastWrong(null)
    setClicked(new Set())
  }

  /* ---------------------------------------------------------------- */
  /*  Helpers de rendu                                                */
  /* ---------------------------------------------------------------- */

  const formatTime = (t: number) => {
    const m = Math.floor(t / 60)
    const s = (t % 60).toFixed(1)
    return m > 0 ? `${m}m ${s}s` : `${s}s`
  }

  const isNewRecord =
    phase === 'done' && (!record || elapsed <= record.timeSec)

  /* ---------------------------------------------------------------- */
  /*  Rendu                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* ---- Sélecteur de taille ---- */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
          Taille :
        </span>
        {GRID_SIZES.map((s) => (
          <button
            key={s}
            onClick={() => handleSizeChange(s)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
              s === gridSize
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {s}×{s}
          </button>
        ))}
      </div>

      {/* ---- Chrono + Erreurs ---- */}
      <div className="flex items-center justify-between">
        <div className="font-mono text-2xl tabular-nums text-gray-800 dark:text-gray-100">
          {formatTime(elapsed)}
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <span>
            Prochain :{' '}
            <strong className="text-indigo-600 dark:text-indigo-400">
              {phase === 'done' ? '✓' : nextExpected}
            </strong>
          </span>
          <span>
            Erreurs :{' '}
            <strong className={errors > 0 ? 'text-red-500' : ''}>
              {errors}
            </strong>
          </span>
        </div>
      </div>

      {/* ---- Record ---- */}
      {record && (
        <div className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
          🏆 Record ({gridSize}×{gridSize}) : {formatTime(record.timeSec)} —{' '}
          {record.errors} erreur{record.errors > 1 ? 's' : ''}
        </div>
      )}

      {/* ---- Grille ---- */}
      <div
        className="mx-auto aspect-square w-full max-w-md"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
          gap: '4px',
        }}
      >
        {grid.map((value, idx) => {
          const done = clicked.has(value)
          const isWrong = lastWrong === value
          const isCenter =
            gridSize % 2 === 1 && idx === Math.floor((gridSize * gridSize) / 2)

          return (
            <button
              key={idx}
              onClick={() => handleCellClick(value, idx)}
              disabled={done || phase !== 'playing'}
              className={`
                flex items-center justify-center rounded-lg
                font-bold transition-all duration-150 select-none
                ${gridSize <= 4 ? 'text-2xl' : gridSize === 5 ? 'text-xl' : 'text-base'}
                ${
                  done
                    ? 'bg-gray-200 text-gray-400 dark:bg-gray-700 dark:text-gray-500'
                    : isWrong
                      ? 'animate-pulse bg-red-500 text-white'
                      : isCenter
                        ? 'bg-indigo-100 text-indigo-800 ring-2 ring-indigo-400 dark:bg-indigo-900/50 dark:text-indigo-300 dark:ring-indigo-500'
                        : 'bg-white text-gray-800 shadow hover:bg-indigo-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'
                }
                ${phase !== 'playing' && !done ? 'cursor-default opacity-70' : ''}
              `}
            >
              {value}
            </button>
          )
        })}
      </div>

      {/* ---- Bouton Démarrer / Recommencer ---- */}
      <div className="flex justify-center">
        <button
          onClick={handleStart}
          className="rounded-xl bg-indigo-600 px-8 py-3 font-semibold text-white shadow-lg transition hover:bg-indigo-700 active:scale-95"
        >
          {phase === 'idle'
            ? 'Démarrer'
            : phase === 'playing'
              ? 'Recommencer'
              : 'Rejouer'}
        </button>
      </div>

      {/* ---- Résultat final ---- */}
      {phase === 'done' && (
        <div
          className={`rounded-xl p-6 text-center shadow ${
            isNewRecord
              ? 'bg-gradient-to-br from-amber-100 to-yellow-50 dark:from-amber-900/40 dark:to-yellow-900/20'
              : 'bg-white dark:bg-gray-800'
          }`}
        >
          {isNewRecord && (
            <p className="mb-2 text-lg font-bold text-amber-600 dark:text-amber-400">
              🎉 Nouveau record !
            </p>
          )}
          <p className="text-3xl font-bold text-gray-800 dark:text-gray-100">
            {formatTime(elapsed)}
          </p>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {errors} erreur{errors !== 1 ? 's' : ''} — Grille {gridSize}×
            {gridSize}
          </p>
        </div>
      )}

      {/* ---- Historique ---- */}
      <div>
        <button
          onClick={() => setShowHistory((v) => !v)}
          className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {showHistory ? 'Masquer' : 'Afficher'} l'historique ({history.length}{' '}
          session{history.length !== 1 ? 's' : ''})
        </button>

        {showHistory && history.length > 0 && (
          <div className="mt-4 space-y-4">
            {/* Courbe de progression */}
            <div className="rounded-xl bg-white p-4 shadow dark:bg-gray-800">
              <h4 className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Progression ({gridSize}×{gridSize})
              </h4>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart
                  data={[...history].reverse().map((r, i) => ({
                    n: i + 1,
                    temps: parseFloat(r.timeSec.toFixed(1)),
                    erreurs: r.errors,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="n" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} unit="s" />
                  <Tooltip
                    formatter={(v, name) =>
                      name === 'Temps' ? `${v}s` : `${v}`
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="temps"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="Temps"
                  />
                  <Line
                    type="monotone"
                    dataKey="erreurs"
                    stroke="#ef4444"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={{ r: 2 }}
                    name="Erreurs"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Tableau récapitulatif */}
            <div className="max-h-60 overflow-y-auto rounded-xl bg-white shadow dark:bg-gray-800">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-2">#</th>
                    <th className="px-4 py-2">Temps</th>
                    <th className="px-4 py-2">Erreurs</th>
                    <th className="px-4 py-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((r, i) => (
                    <tr
                      key={r.id ?? i}
                      className="border-t border-gray-100 dark:border-gray-700"
                    >
                      <td className="px-4 py-2 text-gray-500">
                        {history.length - i}
                      </td>
                      <td className="px-4 py-2 font-medium text-gray-800 dark:text-gray-100">
                        {formatTime(r.timeSec)}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={
                            r.errors > 0 ? 'text-red-500' : 'text-green-600'
                          }
                        >
                          {r.errors}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {new Date(r.createdAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
