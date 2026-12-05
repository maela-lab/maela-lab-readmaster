/**
 * Service Gamification — badges, XP, niveaux, notifications.
 *
 * XP : chaque action rapporte des points.
 * Niveaux : XP croissant (formule quadratique).
 * Badges : conditions vérifiées après chaque action.
 * Les badges de vitesse utilisent la vitesse *effective* (WPM × compréhension).
 */
import { db } from './db'
import type { GamificationProfile, BadgeId } from '../types/types'

/* ================================================================== */
/*  Profil par défaut                                                  */
/* ================================================================== */

const DEFAULT_PROFILE: GamificationProfile = {
  id: 'main',
  xp: 0,
  level: 1,
  badges: [],
  counters: {
    totalWordsRead: 0,
    totalSessionsCompleted: 0,
    totalBooksFinished: 0,
    totalTrainingMinutes: 0,
    totalSchulteCompleted: 0,
    totalFlashcardsReviewed: 0,
    bestEffectiveWpm: 0,
    currentStreakDays: 0,
    longestStreakDays: 0,
    lastActivityDate: '',
  },
  updatedAt: 0,
}

/* ================================================================== */
/*  Niveaux — XP requis                                                */
/* ================================================================== */

/** XP requis pour atteindre le niveau n (n ≥ 1). */
export function xpForLevel(n: number): number {
  if (n <= 1) return 0
  return Math.floor(100 * (n - 1) * (n - 1))
}

/** Niveau correspondant à un total d'XP. */
export function levelFromXp(xp: number): number {
  let lvl = 1
  while (xpForLevel(lvl + 1) <= xp) lvl++
  return lvl
}

/** Progression dans le niveau courant (0..1). */
export function levelProgress(xp: number): number {
  const lvl = levelFromXp(xp)
  const cur = xpForLevel(lvl)
  const next = xpForLevel(lvl + 1)
  if (next === cur) return 1
  return (xp - cur) / (next - cur)
}

export const LEVEL_TITLES: Record<number, string> = {
  1: 'Novice',
  5: 'Apprenti',
  10: 'Lecteur',
  15: 'Lecteur assidu',
  20: 'Sprinteur',
  25: 'Expert',
  30: 'Maître lecteur',
  40: 'Virtuose',
  50: 'Légende',
}

export function getLevelTitle(level: number): string {
  const keys = Object.keys(LEVEL_TITLES)
    .map(Number)
    .sort((a, b) => b - a)
  for (const k of keys) {
    if (level >= k) return LEVEL_TITLES[k]
  }
  return 'Novice'
}

/* ================================================================== */
/*  XP par action                                                      */
/* ================================================================== */

export const XP_REWARDS = {
  /** Par tranche de 100 mots lus. */
  wordsRead100: 5,
  /** Session de lecture terminée. */
  sessionCompleted: 15,
  /** Livre terminé. */
  bookFinished: 100,
  /** Exercice d'entraînement terminé. */
  trainingExercise: 10,
  /** Table de Schulte terminée. */
  schulteCompleted: 8,
  /** Flashcard révisée. */
  flashcardReviewed: 2,
  /** Séance quotidienne du programme adaptatif. */
  dailySessionCompleted: 25,
  /** Badge débloqué (bonus). */
  badgeUnlocked: 50,
  /** Test de vitesse complété. */
  speedTestCompleted: 20,
} as const

/* ================================================================== */
/*  Badges — définitions                                               */
/* ================================================================== */

export interface BadgeDefinition {
  id: BadgeId
  name: string
  description: string
  icon: string
  /** Catégorie pour regrouper l'affichage. */
  category: 'lecture' | 'vitesse' | 'entrainement' | 'regularity' | 'milestone'
  /** Condition de déblocage (évaluée contre les compteurs). */
  condition: (c: GamificationProfile['counters']) => boolean
}

export const BADGES: BadgeDefinition[] = [
  // ── Lecture ──
  {
    id: 'first-session',
    name: 'Premier pas',
    description: 'Terminer sa première session de lecture.',
    icon: '🚀',
    category: 'lecture',
    condition: (c) => c.totalSessionsCompleted >= 1,
  },
  {
    id: 'first-book',
    name: 'Premier livre',
    description: 'Terminer son premier livre.',
    icon: '📕',
    category: 'lecture',
    condition: (c) => c.totalBooksFinished >= 1,
  },
  {
    id: 'bookworm-5',
    name: 'Rat de bibliothèque',
    description: 'Terminer 5 livres.',
    icon: '📚',
    category: 'lecture',
    condition: (c) => c.totalBooksFinished >= 5,
  },
  {
    id: 'bookworm-20',
    name: 'Bibliophile',
    description: 'Terminer 20 livres.',
    icon: '🏛️',
    category: 'lecture',
    condition: (c) => c.totalBooksFinished >= 20,
  },

  // ── Mots lus (milestones) ──
  {
    id: 'words-1k',
    name: '1 000 mots',
    description: 'Lire 1 000 mots au total.',
    icon: '📝',
    category: 'milestone',
    condition: (c) => c.totalWordsRead >= 1_000,
  },
  {
    id: 'words-10k',
    name: '10 000 mots',
    description: 'Lire 10 000 mots au total.',
    icon: '📖',
    category: 'milestone',
    condition: (c) => c.totalWordsRead >= 10_000,
  },
  {
    id: 'words-50k',
    name: '50 000 mots',
    description: 'Lire 50 000 mots au total.',
    icon: '📗',
    category: 'milestone',
    condition: (c) => c.totalWordsRead >= 50_000,
  },
  {
    id: 'words-100k',
    name: '100 000 mots',
    description: 'Lire 100 000 mots au total.',
    icon: '🏆',
    category: 'milestone',
    condition: (c) => c.totalWordsRead >= 100_000,
  },

  // ── Vitesse effective ──
  {
    id: 'speed-200',
    name: 'Croisière',
    description: 'Atteindre 200 MPM effectifs.',
    icon: '🚶',
    category: 'vitesse',
    condition: (c) => c.bestEffectiveWpm >= 200,
  },
  {
    id: 'speed-300',
    name: 'Véloce',
    description: 'Atteindre 300 MPM effectifs.',
    icon: '🏃',
    category: 'vitesse',
    condition: (c) => c.bestEffectiveWpm >= 300,
  },
  {
    id: 'speed-400',
    name: 'Sprinteur',
    description: 'Atteindre 400 MPM effectifs.',
    icon: '⚡',
    category: 'vitesse',
    condition: (c) => c.bestEffectiveWpm >= 400,
  },
  {
    id: 'speed-500',
    name: 'Supersonique',
    description: 'Atteindre 500 MPM effectifs.',
    icon: '🚀',
    category: 'vitesse',
    condition: (c) => c.bestEffectiveWpm >= 500,
  },
  {
    id: 'speed-700',
    name: 'Hyperlecteur',
    description: 'Atteindre 700 MPM effectifs.',
    icon: '💫',
    category: 'vitesse',
    condition: (c) => c.bestEffectiveWpm >= 700,
  },

  // ── Régularité (streak) ──
  {
    id: 'streak-3',
    name: 'Bon début',
    description: '3 jours consécutifs d’activité.',
    icon: '🔥',
    category: 'regularity',
    condition: (c) => c.longestStreakDays >= 3,
  },
  {
    id: 'streak-7',
    name: 'Semaine parfaite',
    description: '7 jours consécutifs d’activité.',
    icon: '🔥',
    category: 'regularity',
    condition: (c) => c.longestStreakDays >= 7,
  },
  {
    id: 'streak-14',
    name: 'Deux semaines',
    description: '14 jours consécutifs d’activité.',
    icon: '🔥',
    category: 'regularity',
    condition: (c) => c.longestStreakDays >= 14,
  },
  {
    id: 'streak-30',
    name: 'Mois d’or',
    description: '30 jours consécutifs d’activité.',
    icon: '👑',
    category: 'regularity',
    condition: (c) => c.longestStreakDays >= 30,
  },

  // ── Entraînement ──
  {
    id: 'schulte-10',
    name: 'Chasseur de chiffres',
    description: 'Terminer 10 tables de Schulte.',
    icon: '🔢',
    category: 'entrainement',
    condition: (c) => c.totalSchulteCompleted >= 10,
  },
  {
    id: 'schulte-50',
    name: 'Maître Schulte',
    description: 'Terminer 50 tables de Schulte.',
    icon: '🎯',
    category: 'entrainement',
    condition: (c) => c.totalSchulteCompleted >= 50,
  },
  {
    id: 'training-60',
    name: 'Première heure',
    description: 'Cumuler 60 minutes d’entraînement.',
    icon: '⏱️',
    category: 'entrainement',
    condition: (c) => c.totalTrainingMinutes >= 60,
  },
  {
    id: 'training-300',
    name: 'Athlète mental',
    description: 'Cumuler 5 heures d’entraînement.',
    icon: '💪',
    category: 'entrainement',
    condition: (c) => c.totalTrainingMinutes >= 300,
  },
  {
    id: 'flashcards-50',
    name: 'Mémorisation',
    description: 'Réviser 50 flashcards.',
    icon: '🧠',
    category: 'entrainement',
    condition: (c) => c.totalFlashcardsReviewed >= 50,
  },
  {
    id: 'flashcards-200',
    name: 'Mémoire d’éléphant',
    description: 'Réviser 200 flashcards.',
    icon: '🐘',
    category: 'entrainement',
    condition: (c) => c.totalFlashcardsReviewed >= 200,
  },
  {
    id: 'sessions-50',
    name: 'Habitué',
    description: 'Terminer 50 sessions de lecture.',
    icon: '📋',
    category: 'milestone',
    condition: (c) => c.totalSessionsCompleted >= 50,
  },
  {
    id: 'sessions-200',
    name: 'Lecteur marathonien',
    description: 'Terminer 200 sessions de lecture.',
    icon: '🏅',
    category: 'milestone',
    condition: (c) => c.totalSessionsCompleted >= 200,
  },
]

/* ================================================================== */
/*  CRUD — Profil                                                      */
/* ================================================================== */

export async function getProfile(): Promise<GamificationProfile> {
  const existing = await db.gamification.get('main')
  if (existing) {
    // Merge pour absorber de nouveaux champs
    return {
      ...DEFAULT_PROFILE,
      ...existing,
      counters: { ...DEFAULT_PROFILE.counters, ...existing.counters },
    }
  }
  const profile = { ...DEFAULT_PROFILE, updatedAt: Date.now() }
  await db.gamification.put(profile)
  return profile
}

async function saveProfile(profile: GamificationProfile): Promise<void> {
  await db.gamification.put({ ...profile, updatedAt: Date.now() })
}

/* ================================================================== */
/*  Streak                                                             */
/* ================================================================== */

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function yesterdayISO(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}

function updateStreak(profile: GamificationProfile): void {
  const today = todayISO()
  const c = profile.counters

  if (c.lastActivityDate === today) return // déjà compté

  if (c.lastActivityDate === yesterdayISO()) {
    c.currentStreakDays += 1
  } else if (c.lastActivityDate !== today) {
    c.currentStreakDays = 1
  }

  if (c.currentStreakDays > c.longestStreakDays) {
    c.longestStreakDays = c.currentStreakDays
  }

  c.lastActivityDate = today
}

/* ================================================================== */
/*  Vérification des badges                                            */
/* ================================================================== */

export interface BadgeNotification {
  badge: BadgeDefinition
  xpGained: number
}

function checkBadges(profile: GamificationProfile): BadgeNotification[] {
  const unlocked = new Set(profile.badges.map((b) => b.badgeId))
  const newBadges: BadgeNotification[] = []

  for (const badge of BADGES) {
    if (unlocked.has(badge.id)) continue
    if (badge.condition(profile.counters)) {
      profile.badges.push({ badgeId: badge.id, unlockedAt: Date.now() })
      profile.xp += XP_REWARDS.badgeUnlocked
      newBadges.push({ badge, xpGained: XP_REWARDS.badgeUnlocked })
    }
  }

  // Recalculer le niveau
  profile.level = levelFromXp(profile.xp)

  return newBadges
}

/* ================================================================== */
/*  Actions publiques                                                  */
/* ================================================================== */

export type GamificationEvent =
  | { type: 'reading'; wordsRead: number; effectiveWpm?: number }
  | { type: 'session-completed' }
  | { type: 'book-finished' }
  | { type: 'training'; durationSec: number }
  | { type: 'schulte-completed' }
  | { type: 'flashcard-reviewed' }
  | { type: 'daily-session-completed' }
  | { type: 'speed-test'; effectiveWpm: number }

/**
 * Enregistre un événement de gamification.
 * Retourne la liste des nouveaux badges débloqués (pour les notifications).
 */
export async function recordEvent(
  event: GamificationEvent,
): Promise<BadgeNotification[]> {
  const profile = await getProfile()
  updateStreak(profile)

  switch (event.type) {
    case 'reading': {
      profile.counters.totalWordsRead += event.wordsRead
      profile.xp += Math.floor(event.wordsRead / 100) * XP_REWARDS.wordsRead100
      if (event.effectiveWpm && event.effectiveWpm > profile.counters.bestEffectiveWpm) {
        profile.counters.bestEffectiveWpm = Math.round(event.effectiveWpm)
      }
      break
    }
    case 'session-completed':
      profile.counters.totalSessionsCompleted += 1
      profile.xp += XP_REWARDS.sessionCompleted
      break
    case 'book-finished':
      profile.counters.totalBooksFinished += 1
      profile.xp += XP_REWARDS.bookFinished
      break
    case 'training':
      profile.counters.totalTrainingMinutes += Math.round(event.durationSec / 60)
      profile.xp += XP_REWARDS.trainingExercise
      break
    case 'schulte-completed':
      profile.counters.totalSchulteCompleted += 1
      profile.xp += XP_REWARDS.schulteCompleted
      break
    case 'flashcard-reviewed':
      profile.counters.totalFlashcardsReviewed += 1
      profile.xp += XP_REWARDS.flashcardReviewed
      break
    case 'daily-session-completed':
      profile.xp += XP_REWARDS.dailySessionCompleted
      break
    case 'speed-test':
      profile.xp += XP_REWARDS.speedTestCompleted
      if (event.effectiveWpm > profile.counters.bestEffectiveWpm) {
        profile.counters.bestEffectiveWpm = Math.round(event.effectiveWpm)
      }
      break
  }

  profile.level = levelFromXp(profile.xp)
  const newBadges = checkBadges(profile)
  await saveProfile(profile)
  return newBadges
}

/** Nombre de badges débloqués / total. */
export function badgeProgress(profile: GamificationProfile): {
  unlocked: number
  total: number
} {
  return { unlocked: profile.badges.length, total: BADGES.length }
}

/** Badge definition par ID. */
export function getBadgeDef(id: BadgeId): BadgeDefinition | undefined {
  return BADGES.find((b) => b.id === id)
}

/** Toutes les catégories. */
export const BADGE_CATEGORIES: {
  key: BadgeDefinition['category']
  label: string
}[] = [
  { key: 'lecture', label: 'Lecture' },
  { key: 'vitesse', label: 'Vitesse effective' },
  { key: 'entrainement', label: 'Entraînement' },
  { key: 'regularity', label: 'Régularité' },
  { key: 'milestone', label: 'Jalons' },
]
