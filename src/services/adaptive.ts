/**
 * Moteur du programme adaptatif (6 semaines).
 *
 * Règles d'ajustement de vitesse :
 *   - compréhension ≥ 80 % → +5 à +10 % de WPM
 *   - compréhension 70–80 % → on garde
 *   - compréhension < 70 % → -10 %
 *
 * Sélection des exercices selon les points faibles.
 * Retest de vitesse chaque dimanche (jour 7).
 */
import { db } from './db'
import type {
  ActivityType,
  AdaptiveProgram,
  DailySessionRecord,
  DayStatus,
  PlannedActivity,
} from '../types/types'

/* ================================================================== */
/*  Constantes                                                         */
/* ================================================================== */

const SESSION_DURATION_SEC = 15 * 60 // 15 minutes
const TOTAL_WEEKS = 6

/** Répartition type d'une séance (en secondes).
 * Gardé comme référence ; la répartition effective est calculée par generateDailyPlan. */
// const BASE_PLAN = [
//   { type: 'reading', durationSec: 300 },
//   { type: 'schulte', durationSec: 120 },
//   { type: 'flash', durationSec: 120 },
//   { type: 'peripheral', durationSec: 120 },
//   { type: 'detection', durationSec: 120 },
//   { type: 'anti-regression', durationSec: 120 },
// ]

/** Le dimanche : retest + exercices légers. */
const RETEST_PLAN: { type: ActivityType; durationSec: number }[] = [
  { type: 'speed-test', durationSec: 300 },
  { type: 'schulte', durationSec: 180 },
  { type: 'flash', durationSec: 180 },
  { type: 'peripheral', durationSec: 180 },
]

/* ================================================================== */
/*  Ajustement de vitesse                                              */
/* ================================================================== */

/**
 * Calcule le nouveau WPM cible en fonction de la compréhension.
 */
export function adjustWpm(currentWpm: number, comprehension: number): number {
  if (comprehension >= 0.8) {
    // +5 % à +10 % selon le niveau de compréhension
    const boost = comprehension >= 0.9 ? 0.1 : 0.05
    return Math.round(currentWpm * (1 + boost))
  }
  if (comprehension >= 0.7) {
    // On garde
    return currentWpm
  }
  // < 70 % → -10 %
  return Math.max(100, Math.round(currentWpm * 0.9))
}

/* ================================================================== */
/*  Sélection d'exercices selon les faiblesses                         */
/* ================================================================== */

const EXERCISE_TYPES: ActivityType[] = [
  'schulte', 'flash', 'peripheral', 'detection', 'anti-regression',
]

/**
 * Génère le plan d'activités pour un jour donné.
 * Les exercices sur lesquels l'utilisateur a un score faible
 * reçoivent plus de temps.
 */
export function generateDailyPlan(
  day: number, // 1–7
  targetWpm: number,
  weaknesses: Partial<Record<ActivityType, number>>,
): PlannedActivity[] {
  // Dimanche = retest
  if (day === 7) {
    return RETEST_PLAN.map((a) => ({
      type: a.type,
      durationSec: a.durationSec,
      targetWpm: a.type === 'reading' || a.type === 'speed-test' ? targetWpm : undefined,
      completed: false,
    }))
  }

  // Calculer les priorités d'exercice
  const scores = EXERCISE_TYPES.map((type) => ({
    type,
    score: weaknesses[type] ?? 75, // score moyen par défaut
  }))

  // Trier par score croissant (les plus faibles en premier)
  scores.sort((a, b) => a.score - b.score)

  // Répartir le temps : lecture fixe 5 min, le reste réparti
  const readingTime = 300
  const exerciseTime = SESSION_DURATION_SEC - readingTime
  const activities: PlannedActivity[] = [
    {
      type: 'reading',
      durationSec: readingTime,
      targetWpm,
      completed: false,
    },
  ]

  // Distribuer : les 2 exercices les plus faibles reçoivent 30 % chacun,
  // les 3 restants se partagent 40 %.
  const weakExercises = scores.slice(0, 2)
  const otherExercises = scores.slice(2)

  for (const ex of weakExercises) {
    activities.push({
      type: ex.type,
      durationSec: Math.round(exerciseTime * 0.3),
      level: weaknesses[ex.type] !== undefined && weaknesses[ex.type]! < 60 ? 1 : undefined,
      completed: false,
    })
  }

  const otherTime = Math.round(exerciseTime * 0.4 / Math.max(otherExercises.length, 1))
  for (const ex of otherExercises) {
    activities.push({
      type: ex.type,
      durationSec: otherTime,
      completed: false,
    })
  }

  return activities
}

/* ================================================================== */
/*  Gestion du programme                                               */
/* ================================================================== */

/** Crée un nouveau programme adaptatif. */
export async function createProgram(initialWpm: number): Promise<AdaptiveProgram> {
  // Désactiver tout programme précédent
  await db.adaptivePrograms
    .where('active')
    .equals(1)
    .modify({ active: false })

  const program: AdaptiveProgram = {
    initialWpm,
    currentTargetWpm: initialWpm,
    currentWeek: 1,
    currentDay: 1,
    weaknesses: {},
    avgComprehension: 0,
    active: true,
    startedAt: Date.now(),
    updatedAt: Date.now(),
  }

  const id = (await db.adaptivePrograms.add(program)) as number
  return { ...program, id }
}

/** Récupère le programme actif. */
export async function getActiveProgram(): Promise<AdaptiveProgram | undefined> {
  const all = await db.adaptivePrograms.where('active').equals(1).toArray()
  return all[0]
}

/** Met à jour le programme. */
export async function updateProgram(
  id: number,
  updates: Partial<AdaptiveProgram>,
): Promise<void> {
  await db.adaptivePrograms.update(id, { ...updates, updatedAt: Date.now() })
}

/** Date ISO du jour. */
function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Récupère la séance du jour ou la génère. */
export async function getTodaySession(
  program: AdaptiveProgram,
): Promise<DailySessionRecord> {
  const date = todayISO()

  // Chercher si une séance existe déjà pour aujourd'hui
  const existing = await db.dailySessions
    .where('programId')
    .equals(program.id!)
    .and((s) => s.date === date)
    .first()

  if (existing) return existing

  // Générer une nouvelle séance
  const activities = generateDailyPlan(
    program.currentDay,
    program.currentTargetWpm,
    program.weaknesses,
  )

  const session: DailySessionRecord = {
    programId: program.id!,
    week: program.currentWeek,
    day: program.currentDay,
    date,
    status: 'available' as DayStatus,
    activities,
    targetWpm: program.currentTargetWpm,
    totalDurationSec: 0,
    createdAt: Date.now(),
  }

  const id = (await db.dailySessions.add(session)) as number
  return { ...session, id }
}

/** Marque une activité comme terminée et met à jour les scores. */
export async function completeActivity(
  sessionId: number,
  activityIndex: number,
  score: number,
): Promise<void> {
  const session = await db.dailySessions.get(sessionId)
  if (!session) return

  const activities = [...session.activities]
  activities[activityIndex] = { ...activities[activityIndex], completed: true, score }

  await db.dailySessions.update(sessionId, { activities })
}

/** Termine la séance du jour et applique les règles d'ajustement. */
export async function completeSession(
  sessionId: number,
  totalDurationSec: number,
): Promise<{ newWpm: number; wpmChange: number }> {
  const session = await db.dailySessions.get(sessionId)
  if (!session) return { newWpm: 0, wpmChange: 0 }

  const program = await db.adaptivePrograms.get(session.programId)
  if (!program) return { newWpm: 0, wpmChange: 0 }

  // Calculer la compréhension moyenne de la séance
  const scored = session.activities.filter((a) => a.score !== undefined)
  const avgScore = scored.length > 0
    ? scored.reduce((sum, a) => sum + (a.score ?? 0), 0) / scored.length / 100
    : 0.75

  // Mettre à jour les faiblesses
  const weaknesses = { ...program.weaknesses }
  for (const a of session.activities) {
    if (a.score !== undefined && a.type !== 'reading' && a.type !== 'speed-test') {
      const prev = weaknesses[a.type] ?? 75
      // Moyenne mobile
      weaknesses[a.type] = Math.round((prev * 0.6 + a.score * 0.4))
    }
  }

  // Ajuster le WPM
  const newWpm = adjustWpm(program.currentTargetWpm, avgScore)
  const wpmChange = newWpm - program.currentTargetWpm

  // Avancer dans le programme
  let nextDay = program.currentDay + 1
  let nextWeek = program.currentWeek
  if (nextDay > 7) {
    nextDay = 1
    nextWeek += 1
  }
  const stillActive = nextWeek <= TOTAL_WEEKS

  // Mettre à jour le programme
  await updateProgram(program.id!, {
    currentTargetWpm: newWpm,
    currentDay: nextDay,
    currentWeek: nextWeek,
    weaknesses,
    avgComprehension: avgScore,
    active: stillActive,
  })

  // Marquer la séance comme terminée
  await db.dailySessions.update(sessionId, {
    status: 'completed' as DayStatus,
    comprehension: avgScore,
    totalDurationSec,
    completedAt: Date.now(),
  })

  return { newWpm, wpmChange }
}

/** Historique des séances pour le programme actif. */
export async function getProgramSessions(
  programId: number,
): Promise<DailySessionRecord[]> {
  return db.dailySessions
    .where('programId')
    .equals(programId)
    .sortBy('createdAt')
}

/** Nombre de séances terminées cette semaine. */
export async function getWeekProgress(
  programId: number,
  week: number,
): Promise<{ completed: number; total: number }> {
  const sessions = await db.dailySessions
    .where('programId')
    .equals(programId)
    .and((s) => s.week === week)
    .toArray()

  return {
    completed: sessions.filter((s) => s.status === 'completed').length,
    total: 7,
  }
}

/** Labels lisibles pour les types d'activité. */
export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  reading: 'Lecture',
  schulte: 'Schulte',
  flash: 'Flash',
  peripheral: 'Périphérique',
  detection: 'Détection',
  'anti-regression': 'Anti-régression',
  'speed-test': 'Test de vitesse',
}

export const ACTIVITY_ICONS: Record<ActivityType, string> = {
  reading: '📖',
  schulte: '🔢',
  flash: '⚡',
  peripheral: '👁',
  detection: '🎯',
  'anti-regression': '🚫',
  'speed-test': '⏱',
}
