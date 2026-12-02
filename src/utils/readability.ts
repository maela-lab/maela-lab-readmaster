import type { Readability, ReadabilityLevel } from '../types'

const VOWELS = 'aeiouyàâäéèêëîïôöùûüœæ'

/**
 * Estimation du nombre de syllabes d'un mot français.
 * Heuristique : groupes de voyelles contiguës, moins le « e » muet final
 * (après consonne). Suffisant pour un indice de lisibilité, pas pour de la phonétique.
 */
export function countSyllables(rawWord: string): number {
  const w = rawWord.toLowerCase().replace(/[^a-zàâäéèêëîïôöùûüœæç]/g, '')
  if (!w) return 0
  let groups = 0
  let inGroup = false
  for (const ch of w) {
    const v = VOWELS.includes(ch)
    if (v && !inGroup) groups++
    inGroup = v
  }
  if (groups > 1) {
    const last = w[w.length - 1]
    const prev = w[w.length - 2]
    const endsE = last === 'e' && !VOWELS.includes(prev)
    const endsES = w.endsWith('es') && w.length > 2 && !VOWELS.includes(w[w.length - 3])
    if (endsE || endsES) groups--
  }
  return Math.max(1, groups)
}

/** Découpe en phrases (. ! ? … ; les points d'abréviation courts sont tolérés). */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…]["»”')\]]?)\s+(?=[A-ZÀ-ÖØ-Þ«"“(\d—–-])|\n{2,}/u)
    .map((s) => s.trim())
    .filter((s) => /\p{L}/u.test(s))
}

export function levelFromScore(score: number): ReadabilityLevel {
  if (score >= 90) return 'very-easy'
  if (score >= 80) return 'easy'
  if (score >= 70) return 'fairly-easy'
  if (score >= 60) return 'standard'
  if (score >= 50) return 'fairly-hard'
  if (score >= 30) return 'hard'
  return 'very-hard'
}

export const LEVEL_LABEL: Record<ReadabilityLevel, string> = {
  'very-easy': 'Très facile',
  easy: 'Facile',
  'fairly-easy': 'Assez facile',
  standard: 'Standard',
  'fairly-hard': 'Assez difficile',
  hard: 'Difficile',
  'very-hard': 'Très difficile',
}

/**
 * Indice de Kandel & Moles (1958), adaptation française de Flesch :
 *   score = 207 − 1,015 × (mots / phrases) − 73,6 × (syllabes / mots)
 */
export function computeReadability(text: string): Readability {
  const words = text.split(/\s+/).filter((w) => /\p{L}/u.test(w))
  const sentences = splitSentences(text)
  if (words.length === 0 || sentences.length === 0) {
    return { score: 0, level: 'very-hard', sentenceCount: 0, avgSentenceLength: 0, avgSyllablesPerWord: 0 }
  }
  let syllables = 0
  for (const w of words) syllables += countSyllables(w)
  const asl = words.length / sentences.length
  const asw = syllables / words.length
  const raw = 207 - 1.015 * asl - 73.6 * asw
  const score = Math.round(Math.min(100, Math.max(0, raw)))
  return {
    score,
    level: levelFromScore(score),
    sentenceCount: sentences.length,
    avgSentenceLength: Math.round(asl * 10) / 10,
    avgSyllablesPerWord: Math.round(asw * 100) / 100,
  }
}
