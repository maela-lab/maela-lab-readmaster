/**
 * Service de calcul et d'enregistrement des tests de vitesse.
 *
 * - MPM = mots / (durée en secondes / 60)
 * - Compréhension = bonnes réponses / total questions
 * - Vitesse effective = MPM × compréhension
 * - Niveaux basés sur la vitesse effective
 */

import { db } from './db'
import type { ReadingLevel, SpeedTestResult } from '../types'

/* ------------------------------------------------------------------ */
/* Seuils de niveaux (sur la vitesse effective)                        */
/* ------------------------------------------------------------------ */

export const LEVEL_THRESHOLDS: { level: ReadingLevel; min: number; label: string }[] = [
  { level: 'expert', min: 400, label: 'Expert' },
  { level: 'avance', min: 300, label: 'Avancé' },
  { level: 'intermediaire', min: 200, label: 'Intermédiaire' },
  { level: 'debutant', min: 0, label: 'Débutant' },
]

export function getLevel(effectiveWpm: number): ReadingLevel {
  for (const t of LEVEL_THRESHOLDS) {
    if (effectiveWpm >= t.min) return t.level
  }
  return 'debutant'
}

export function getLevelLabel(level: ReadingLevel): string {
  return LEVEL_THRESHOLDS.find((t) => t.level === level)?.label ?? 'Débutant'
}

/* ------------------------------------------------------------------ */
/* Calculs                                                             */
/* ------------------------------------------------------------------ */

export interface SpeedTestCalc {
  wpm: number
  comprehension: number
  effectiveWpm: number
  level: ReadingLevel
  correctAnswers: number
}

/**
 * Calcule les métriques du test de vitesse.
 *
 * @param wordCount   Nombre de mots du texte
 * @param durationSec Durée de lecture en secondes
 * @param correct     Nombre de bonnes réponses
 * @param total       Nombre total de questions
 */
export function calculateSpeedTest(
  wordCount: number,
  durationSec: number,
  correct: number,
  total: number,
): SpeedTestCalc {
  const wpm = durationSec > 0 ? Math.round(wordCount / (durationSec / 60)) : 0
  const comprehension = total > 0 ? correct / total : 0
  const effectiveWpm = Math.round(wpm * comprehension)
  const level = getLevel(effectiveWpm)
  return { wpm, comprehension, effectiveWpm, level, correctAnswers: correct }
}

/* ------------------------------------------------------------------ */
/* Persistance                                                         */
/* ------------------------------------------------------------------ */

export async function saveSpeedTestResult(result: Omit<SpeedTestResult, 'id'>): Promise<number> {
  const id = await db.speedTests.add(result as SpeedTestResult)
  return id!
}

export async function getSpeedTestHistory(): Promise<SpeedTestResult[]> {
  return db.speedTests.orderBy('createdAt').reverse().toArray()
}

export async function getLatestSpeedTest(): Promise<SpeedTestResult | undefined> {
  return db.speedTests.orderBy('createdAt').last()
}
