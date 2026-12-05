/**
 * Page « Séance du jour » — programme adaptatif de 6 semaines.
 * Affiche les activités du jour, timer global, progression semaine.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { PageHeader } from '../components/ui/PageHeader'
import type { AdaptiveProgram, DailySessionRecord, PlannedActivity } from '../types/types'
import {
  getActiveProgram,
  getTodaySession,
  completeActivity,
  completeSession,
  createProgram,
  getProgramSessions,
  getWeekProgress,
  ACTIVITY_LABELS,
  ACTIVITY_ICONS,
} from '../services/adaptive'
import { getLatestEffectiveWpm } from '../services/stats'

type ViewState = 'loading' | 'no-program' | 'session' | 'completed' | 'program-done'

export default function DailySessionPage() {
  const navigate = useNavigate()
  const [view, setView] = useState<ViewState>('loading')
  const [program, setProgram] = useState<AdaptiveProgram | null>(null)
  const [session, setSession] = useState<DailySessionRecord | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [weekProgress, setWeekProgress] = useState({ completed: 0, total: 7 })
  const [pastSessions, setPastSessions] = useState<DailySessionRecord[]>([])
  const [result, setResult] = useState<{ newWpm: number; wpmChange: number } | null>(null)
  const [activeActivity, setActiveActivity] = useState<number | null>(null)
  const [activityStart, setActivityStart] = useState(0)

  const timerRef = useRef(0)
  const sessionStartRef = useRef(0)

  /* ---------------------------------------------------------------- */
  /*  Chargement initial                                               */
  /* ---------------------------------------------------------------- */

  const load = useCallback(async () => {
    const prog = await getActiveProgram()
    if (!prog) {
      setView('no-program')
      return
    }
    if (!prog.active) {
      setView('program-done')
      setProgram(prog)
      const sessions = await getProgramSessions(prog.id!)
      setPastSessions(sessions)
      return
    }

    setProgram(prog)
    const sess = await getTodaySession(prog)
    setSession(sess)

    if (sess.status === 'completed') {
      setView('completed')
      const sessions = await getProgramSessions(prog.id!)
      setPastSessions(sessions)
    } else {
      setView('session')
    }

    const wp = await getWeekProgress(prog.id!, prog.currentWeek)
    setWeekProgress(wp)
  }, [])

  useEffect(() => {
    void load()
    return () => clearInterval(timerRef.current)
  }, [load])

  /* ---------------------------------------------------------------- */
  /*  Timer global                                                     */
  /* ---------------------------------------------------------------- */

  const startGlobalTimer = () => {
    sessionStartRef.current = Date.now()
    clearInterval(timerRef.current)
    timerRef.current = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - sessionStartRef.current) / 1000))
    }, 1000)
  }

  /* ---------------------------------------------------------------- */
  /*  Actions                                                          */
  /* ---------------------------------------------------------------- */

  const handleCreateProgram = async () => {
    const wpm = (await getLatestEffectiveWpm()) ?? 200
    const prog = await createProgram(wpm)
    setProgram(prog)
    const sess = await getTodaySession(prog)
    setSession(sess)
    setView('session')
    startGlobalTimer()
  }

  const handleStartActivity = (index: number) => {
    setActiveActivity(index)
    setActivityStart(Date.now())
    if (sessionStartRef.current === 0) startGlobalTimer()
  }

  const handleCompleteActivity = async (index: number, score: number) => {
    if (!session) return
    await completeActivity(session.id!, index, score)
    // Recharger la séance
    const updated = await getTodaySession(program!)
    setSession(updated)
    setActiveActivity(null)
  }

  const handleFinishSession = async () => {
    if (!session) return
    clearInterval(timerRef.current)
    const totalSec = Math.floor((Date.now() - sessionStartRef.current) / 1000)
    const res = await completeSession(session.id!, totalSec)
    setResult(res)
    setView('completed')
    // Recharger
    const prog = await getActiveProgram()
    if (prog) {
      setProgram(prog)
      const sessions = await getProgramSessions(prog.id!)
      setPastSessions(sessions)
      const wp = await getWeekProgress(prog.id!, prog.currentWeek)
      setWeekProgress(wp)
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Helpers                                                          */
  /* ---------------------------------------------------------------- */

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const allDone = session?.activities.every((a) => a.completed) ?? false

  /* ---------------------------------------------------------------- */
  /*  Rendu                                                            */
  /* ---------------------------------------------------------------- */

  if (view === 'loading') {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <PageHeader
        title="Séance du jour"
        subtitle={
          program
            ? `Semaine ${program.currentWeek}/6 — Jour ${program.currentDay}/7 — Cible : ${program.currentTargetWpm} MPM`
            : 'Programme adaptatif de 6 semaines'
        }
      />

      {/* ============================================= */}
      {/* PAS DE PROGRAMME                              */}
      {/* ============================================= */}
      {view === 'no-program' && (
        <div className="space-y-6 rounded-2xl bg-white p-8 text-center shadow dark:bg-gray-800">
          <div className="text-5xl">🎯</div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
            Démarrer le programme adaptatif
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            6 semaines de séances quotidiennes de 15 minutes.
            La vitesse et les exercices s'adaptent automatiquement à votre niveau.
          </p>
          <ul className="mx-auto max-w-sm space-y-2 text-left text-sm text-gray-600 dark:text-gray-300">
            <li>✓ Ajustement automatique de la vitesse cible</li>
            <li>✓ Exercices ciblés sur vos points faibles</li>
            <li>✓ Retest de vitesse chaque semaine</li>
            <li>✓ Suivi de progression complet</li>
          </ul>
          <button
            onClick={() => void handleCreateProgram()}
            className="rounded-xl bg-indigo-600 px-8 py-3 font-semibold text-white shadow-lg transition hover:bg-indigo-700 active:scale-95"
          >
            Commencer le programme
          </button>
          <p className="text-xs text-gray-400">
            Votre WPM initial sera basé sur votre dernier test de vitesse.
          </p>
        </div>
      )}

      {/* ============================================= */}
      {/* SÉANCE EN COURS                               */}
      {/* ============================================= */}
      {view === 'session' && session && (
        <>
          {/* Barre de progression semaine */}
          <div className="flex items-center gap-2">
            {Array.from({ length: 7 }, (_, i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition ${
                  i < weekProgress.completed
                    ? 'bg-indigo-500'
                    : i === program!.currentDay - 1
                      ? 'bg-indigo-300 dark:bg-indigo-700'
                      : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
            <span className="text-xs text-gray-500 tabular-nums">
              {weekProgress.completed}/7
            </span>
          </div>

          {/* Timer global */}
          <div className="flex items-center justify-between rounded-xl bg-indigo-50 px-5 py-3 dark:bg-indigo-900/30">
            <div className="text-sm text-indigo-700 dark:text-indigo-300">
              Temps écoulé
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
              {formatTime(elapsed)}
            </div>
            <div className="text-sm text-indigo-500">
              / {formatTime(15 * 60)}
            </div>
          </div>

          {/* Liste des activités */}
          <div className="space-y-3">
            {session.activities.map((activity, i) => (
              <ActivityCard
                key={i}
                activity={activity}
                isActive={activeActivity === i}
                activityStart={activityStart}
                onStart={() => handleStartActivity(i)}
                onComplete={(score) => void handleCompleteActivity(i, score)}
              />
            ))}
          </div>

          {/* Bouton Terminer */}
          <div className="flex justify-center pt-4">
            <button
              onClick={() => void handleFinishSession()}
              disabled={!allDone && elapsed < 60}
              className={`rounded-xl px-8 py-3 font-semibold shadow-lg transition active:scale-95 ${
                allDone
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-gray-300 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
              }`}
            >
              {allDone ? '✓ Terminer la séance' : 'Terminer (activités incomplètes)'}
            </button>
          </div>
        </>
      )}

      {/* ============================================= */}
      {/* SÉANCE TERMINÉE                               */}
      {/* ============================================= */}
      {view === 'completed' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-8 text-center shadow dark:bg-gray-800">
            <div className="text-5xl">🎉</div>
            <h2 className="mt-3 text-xl font-bold text-gray-800 dark:text-gray-100">
              Séance terminée !
            </h2>
            {result && (
              <div className="mt-4 space-y-2">
                <p className="text-sm text-gray-500">Nouveau WPM cible :</p>
                <p className="text-3xl font-bold text-indigo-600">
                  {result.newWpm} MPM
                </p>
                <p className={`text-sm font-medium ${
                  result.wpmChange > 0
                    ? 'text-green-600'
                    : result.wpmChange < 0
                      ? 'text-red-500'
                      : 'text-gray-500'
                }`}>
                  {result.wpmChange > 0 ? '+' : ''}{result.wpmChange} MPM
                  {result.wpmChange > 0
                    ? ' — Bravo, compréhension excellente !'
                    : result.wpmChange < 0
                      ? ' — Ralentissez pour mieux comprendre'
                      : ' — Maintien du rythme'}
                </p>
              </div>
            )}
          </div>

          {/* Courbe de progression */}
          {pastSessions.length > 1 && (
            <div className="rounded-xl bg-white p-4 shadow dark:bg-gray-800">
              <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Progression du programme
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart
                  data={pastSessions
                    .filter((s) => s.status === 'completed')
                    .map((s, i) => ({
                      n: i + 1,
                      wpm: s.targetWpm,
                      comp: s.comprehension
                        ? Math.round(s.comprehension * 100)
                        : undefined,
                    }))}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="n" tick={{ fontSize: 12 }} label={{ value: 'Séance', position: 'bottom', fontSize: 11 }} />
                  <YAxis yAxisId="wpm" tick={{ fontSize: 12 }} unit=" MPM" />
                  <YAxis yAxisId="comp" orientation="right" tick={{ fontSize: 12 }} unit="%" domain={[0, 100]} />
                  <Tooltip />
                  <Line yAxisId="wpm" type="monotone" dataKey="wpm" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="WPM cible" />
                  <Line yAxisId="comp" type="monotone" dataKey="comp" stroke="#10b981" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 2 }} name="Compréhension" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="flex justify-center">
            <button
              onClick={() => navigate('/')}
              className="rounded-lg bg-gray-200 px-6 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300"
            >
              Retour à la bibliothèque
            </button>
          </div>
        </div>
      )}

      {/* ============================================= */}
      {/* PROGRAMME TERMINÉ (6 semaines)                */}
      {/* ============================================= */}
      {view === 'program-done' && program && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-gradient-to-br from-amber-100 to-yellow-50 p-8 text-center shadow dark:from-amber-900/40 dark:to-yellow-900/20">
            <div className="text-5xl">🏆</div>
            <h2 className="mt-3 text-xl font-bold text-gray-800 dark:text-gray-100">
              Programme de 6 semaines terminé !
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              WPM initial : {program.initialWpm} → WPM final : {program.currentTargetWpm}
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">
              +{Math.max(0, program.currentTargetWpm - program.initialWpm)} MPM
            </p>
          </div>

          <div className="flex justify-center gap-4">
            <button
              onClick={() => void handleCreateProgram()}
              className="rounded-xl bg-indigo-600 px-6 py-2 font-semibold text-white transition hover:bg-indigo-700"
            >
              Nouveau programme
            </button>
            <button
              onClick={() => navigate('/')}
              className="rounded-lg bg-gray-200 px-6 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300"
            >
              Bibliothèque
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ================================================================== */
/*  Sous-composant : carte d'activité                                  */
/* ================================================================== */

function ActivityCard({
  activity,
  isActive,
  activityStart,
  onStart,
  onComplete,
}: {
  activity: PlannedActivity
  isActive: boolean
  activityStart: number
  onStart: () => void
  onComplete: (score: number) => void
}) {
  const [score, setScore] = useState('')
  const [activityElapsed, setActivityElapsed] = useState(0)
  const rafRef = useRef(0)

  useEffect(() => {
    if (!isActive) return
    const tick = () => {
      setActivityElapsed(Math.floor((Date.now() - activityStart) / 1000))
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [isActive, activityStart])

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  if (activity.completed) {
    return (
      <div className="flex items-center gap-4 rounded-xl bg-green-50 px-5 py-3 dark:bg-green-900/20">
        <span className="text-xl">{ACTIVITY_ICONS[activity.type]}</span>
        <div className="flex-1">
          <p className="font-medium text-green-800 dark:text-green-300">
            {ACTIVITY_LABELS[activity.type]}
          </p>
          <p className="text-xs text-green-600 dark:text-green-400">
            Score : {activity.score}%
          </p>
        </div>
        <span className="text-lg text-green-600">✓</span>
      </div>
    )
  }

  if (isActive) {
    return (
      <div className="rounded-xl border-2 border-indigo-400 bg-indigo-50 px-5 py-4 dark:border-indigo-600 dark:bg-indigo-900/30">
        <div className="flex items-center gap-4">
          <span className="text-xl">{ACTIVITY_ICONS[activity.type]}</span>
          <div className="flex-1">
            <p className="font-semibold text-indigo-800 dark:text-indigo-200">
              {ACTIVITY_LABELS[activity.type]}
            </p>
            <p className="text-xs text-indigo-500">
              {formatDuration(activityElapsed)} / {formatDuration(activity.durationSec)}
              {activity.targetWpm ? ` — Cible : ${activity.targetWpm} MPM` : ''}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <input
            type="number"
            min="0"
            max="100"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="Score (0-100)"
            className="w-32 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500 dark:border-indigo-600 dark:bg-gray-800"
          />
          <button
            onClick={() => onComplete(parseInt(score) || 75)}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Terminé
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-4 rounded-xl bg-white px-5 py-3 shadow transition hover:shadow-md dark:bg-gray-800">
      <span className="text-xl">{ACTIVITY_ICONS[activity.type]}</span>
      <div className="flex-1">
        <p className="font-medium text-gray-800 dark:text-gray-100">
          {ACTIVITY_LABELS[activity.type]}
        </p>
        <p className="text-xs text-gray-500">
          {formatDuration(activity.durationSec)}
          {activity.targetWpm ? ` — Cible : ${activity.targetWpm} MPM` : ''}
        </p>
      </div>
      <button
        onClick={onStart}
        className="rounded-lg bg-gray-100 px-4 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
      >
        Démarrer
      </button>
    </div>
  )
}
