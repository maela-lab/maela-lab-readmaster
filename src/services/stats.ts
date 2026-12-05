/**
 * Service de statistiques : sauvegarde de sessions de lecture,
 * calcul d'agrégats (temps total, mots, pages, vitesse, compréhension,
 * streak de jours consécutifs, progression quotidienne).
 */
import { db } from './db'
import type { DailyStat, ID, ReadingMode, Session, StatsSummary } from '../types'

/* ------------------------------------------------------------------ */
/* Enregistrement de session                                           */
/* ------------------------------------------------------------------ */

export interface SessionInput {
  documentId?: ID
  mode: ReadingMode
  durationSec: number
  wordsRead: number
  startWord?: number
  endWord?: number
  avgWpm: number
  peakWpm?: number
  comprehension?: number
}

/** Enregistre une session de lecture terminée. */
export async function saveSession(input: SessionInput): Promise<ID> {
  const session: Session = {
    kind: 'reading',
    documentId: input.documentId,
    mode: input.mode,
    startedAt: Date.now() - input.durationSec * 1000,
    endedAt: Date.now(),
    durationSec: input.durationSec,
    wordsRead: input.wordsRead,
    startWord: input.startWord,
    endWord: input.endWord,
    avgWpm: input.avgWpm,
    peakWpm: input.peakWpm,
    comprehension: input.comprehension,
    pauses: 0,
  }
  const id = await db.sessions.add(session)
  return id!
}

/* ------------------------------------------------------------------ */
/* Statistiques agrégées                                               */
/* ------------------------------------------------------------------ */

/** Retourne toutes les sessions de lecture. */
export async function getAllSessions(): Promise<Session[]> {
  return db.sessions.where('kind').equals('reading').toArray()
}

/** Nombre de documents dont le status est « finished ». */
async function countFinishedDocs(): Promise<number> {
  return db.documents.where('status').equals('finished').count()
}

/** Calcule le résumé statistique global. */
export async function getStatsSummary(): Promise<StatsSummary> {
  const sessions = await getAllSessions()
  const finished = await countFinishedDocs()

  if (sessions.length === 0) {
    return {
      totalWords: 0,
      totalMinutes: 0,
      totalSessions: 0,
      documentsFinished: finished,
      avgWpm: 0,
      bestWpm: 0,
      avgComprehension: undefined,
      currentStreakDays: 0,
      longestStreakDays: 0,
    }
  }

  const totalWords = sessions.reduce((s, x) => s + x.wordsRead, 0)
  const totalSec = sessions.reduce((s, x) => s + x.durationSec, 0)
  const totalMinutes = Math.round(totalSec / 60)
  const bestWpm = Math.max(...sessions.map((s) => s.avgWpm))

  // Moyenne pondérée de la vitesse (par le nombre de mots)
  const avgWpm =
    totalWords > 0
      ? Math.round(sessions.reduce((s, x) => s + x.avgWpm * x.wordsRead, 0) / totalWords)
      : 0

  // Moyenne de compréhension (seulement les sessions avec un score)
  const withComp = sessions.filter((s) => s.comprehension != null)
  const avgComprehension =
    withComp.length > 0
      ? withComp.reduce((s, x) => s + x.comprehension!, 0) / withComp.length
      : undefined

  // Streak
  const { current, longest } = computeStreak(sessions)

  return {
    totalWords,
    totalMinutes,
    totalSessions: sessions.length,
    documentsFinished: finished,
    avgWpm,
    bestWpm,
    avgComprehension,
    currentStreakDays: current,
    longestStreakDays: longest,
  }
}

/* ------------------------------------------------------------------ */
/* Statistiques quotidiennes (pour la courbe)                          */
/* ------------------------------------------------------------------ */

/** Regroupe les sessions par jour (YYYY-MM-DD). */
export async function getDailyStats(lastNDays = 30): Promise<DailyStat[]> {
  const sessions = await getAllSessions()

  // Regroupement par date
  const byDate = new Map<string, Session[]>()
  for (const s of sessions) {
    const d = dateKey(s.startedAt)
    const arr = byDate.get(d) ?? []
    arr.push(s)
    byDate.set(d, arr)
  }

  // Générer les N derniers jours (même vides)
  const result: DailyStat[] = []
  const today = new Date()
  for (let i = lastNDays - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = dateKey(d.getTime())
    const daySessions = byDate.get(key) ?? []

    const words = daySessions.reduce((s, x) => s + x.wordsRead, 0)
    const sec = daySessions.reduce((s, x) => s + x.durationSec, 0)
    const withComp = daySessions.filter((x) => x.comprehension != null)

    result.push({
      date: key,
      minutes: Math.round(sec / 60),
      words,
      avgWpm: words > 0
        ? Math.round(daySessions.reduce((s, x) => s + x.avgWpm * x.wordsRead, 0) / words)
        : 0,
      avgComprehension:
        withComp.length > 0
          ? withComp.reduce((s, x) => s + x.comprehension!, 0) / withComp.length
          : undefined,
      sessions: daySessions.length,
    })
  }

  return result
}

/* ------------------------------------------------------------------ */
/* Vitesse effective (from speedTest results)                          */
/* ------------------------------------------------------------------ */

/** Dernière vitesse effective mesurée (test de vitesse). */
export async function getLatestEffectiveWpm(): Promise<number | undefined> {
  const latest = await db.speedTests.orderBy('createdAt').last()
  return latest?.effectiveWpm
}

/** Historique des vitesses effectives. */
export async function getEffectiveWpmHistory(): Promise<{ date: string; effectiveWpm: number }[]> {
  const all = await db.speedTests.orderBy('createdAt').toArray()
  return all.map((t) => ({
    date: dateKey(t.createdAt),
    effectiveWpm: t.effectiveWpm,
  }))
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Clé YYYY-MM-DD à partir d'un timestamp. */
function dateKey(ts: number): string {
  const d = new Date(ts)
  return d.toISOString().slice(0, 10)
}

/** Calcule le streak courant et le plus long. */
function computeStreak(sessions: Session[]): { current: number; longest: number } {
  if (sessions.length === 0) return { current: 0, longest: 0 }

  // Jours uniques triés
  const days = [...new Set(sessions.map((s) => dateKey(s.startedAt)))].sort()
  if (days.length === 0) return { current: 0, longest: 0 }

  let longest = 1
  let run = 1
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1])
    const cur = new Date(days[i])
    const diff = (cur.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    if (Math.round(diff) === 1) {
      run++
      longest = Math.max(longest, run)
    } else {
      run = 1
    }
  }

  // Le streak courant : est-ce que le dernier jour est aujourd'hui ou hier ?
  const lastDay = days[days.length - 1]
  const todayKey = dateKey(Date.now())
  const yesterdayKey = dateKey(Date.now() - 86_400_000)
  const isCurrent = lastDay === todayKey || lastDay === yesterdayKey

  // Recalculer le streak courant en remontant depuis la fin
  let current = 1
  if (isCurrent) {
    for (let i = days.length - 2; i >= 0; i--) {
      const prev = new Date(days[i])
      const cur = new Date(days[i + 1])
      const diff = (cur.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
      if (Math.round(diff) === 1) current++
      else break
    }
  } else {
    current = 0
  }

  return { current, longest: Math.max(longest, current) }
}
