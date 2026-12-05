/**
 * Service de recommandation de mode de lecture (Module 0).
 *
 * Règles simples basées sur :
 * - la préférence d'apprentissage de l'utilisateur
 * - sa vitesse effective (dernier test ou sessions récentes)
 * - son score de compréhension moyen
 * - la difficulté du texte (readability)
 * - son objectif
 */

import type {
  LearningGoal,
  LearningPreference,
  ModeRecommendation,
  ReadabilityLevel,
  ReadingMode,
} from '../types'

/* ------------------------------------------------------------------ */
/* Difficulté                                                          */
/* ------------------------------------------------------------------ */

const DIFFICULTY_WEIGHT: Record<ReadabilityLevel, number> = {
  'very-easy': 1,
  'easy': 2,
  'fairly-easy': 3,
  'standard': 4,
  'fairly-hard': 5,
  'hard': 6,
  'very-hard': 7,
}

function isDifficult(level: ReadabilityLevel): boolean {
  return DIFFICULTY_WEIGHT[level] >= 5
}

/* ------------------------------------------------------------------ */
/* Préférence → mode par défaut                                        */
/* ------------------------------------------------------------------ */

const PREFERENCE_MODE: Record<Exclude<LearningPreference, 'auto'>, ReadingMode> = {
  read: 'scroll',
  listen: 'listen',
  'listen-read': 'listen-read',
  'read-aloud': 'scroll', // pas de mode micro intégré encore — scroll par défaut
}

/* ------------------------------------------------------------------ */
/* Recommandation principale                                           */
/* ------------------------------------------------------------------ */

export interface RecommendationInput {
  preference: LearningPreference
  goal: LearningGoal
  /** Vitesse effective la plus récente (MPM × compréhension). 0 si aucune donnée. */
  effectiveWpm: number
  /** Compréhension moyenne (0–1). -1 si aucune donnée. */
  avgComprehension: number
  /** Niveau de lisibilité du document (optionnel). */
  readability?: ReadabilityLevel
}

export function recommendMode(input: RecommendationInput): ModeRecommendation {
  const { preference, goal, effectiveWpm, avgComprehension, readability } = input

  // 1. Si la préférence est explicite (pas auto), on la respecte en premier
  if (preference !== 'auto') {
    const mode = PREFERENCE_MODE[preference]
    return {
      mode,
      reason: reasonForPreference(preference, mode),
    }
  }

  // 2. Mode auto : décision par règles

  const difficult = readability ? isDifficult(readability) : false
  const lowComprehension = avgComprehension >= 0 && avgComprehension < 0.6
  const beginner = effectiveWpm > 0 && effectiveWpm < 200

  // Texte difficile + faible compréhension → listen-read (double canal)
  if (difficult && lowComprehension) {
    return {
      mode: 'listen-read',
      reason:
        'Ce texte est complexe et votre compréhension peut progresser. Le mode Lire + Écouter combine les deux canaux pour une meilleure assimilation.',
    }
  }

  // Texte difficile → pacer (lecture guidée, plus attentive)
  if (difficult) {
    return {
      mode: 'pacer',
      reason:
        'Ce texte est assez dense. Le mode Pacer guide votre regard pour maintenir concentration et compréhension.',
    }
  }

  // Objectif vitesse + lecteur confirmé → rsvp
  if (goal === 'speed' && effectiveWpm >= 300) {
    return {
      mode: 'rsvp',
      reason:
        'Vous êtes déjà un lecteur rapide. Le mode RSVP pousse votre vitesse encore plus loin en éliminant les mouvements oculaires.',
    }
  }

  // Objectif vitesse + lecteur intermédiaire → pacer
  if (goal === 'speed' && effectiveWpm >= 200) {
    return {
      mode: 'pacer',
      reason:
        'Le mode Pacer vous aide à augmenter progressivement votre vitesse en guidant vos yeux sur le texte.',
    }
  }

  // Objectif compréhension ou mémorisation → listen-read
  if (goal === 'comprehension' || goal === 'memorize') {
    return {
      mode: 'listen-read',
      reason:
        'Le mode Lire + Écouter engage deux canaux sensoriels simultanément, ce qui améliore la compréhension et la rétention.',
    }
  }

  // Objectif fatigue → listen
  if (goal === 'fatigue') {
    return {
      mode: 'listen',
      reason:
        'Le mode Écouter réduit la fatigue visuelle en laissant la synthèse vocale lire pour vous.',
    }
  }

  // Faible compréhension → chunk (lecture par groupes pour mieux structurer)
  if (lowComprehension) {
    return {
      mode: 'chunk',
      reason:
        'Le mode Chunk regroupe les mots en blocs de sens, ce qui aide à mieux structurer la lecture et améliorer la compréhension.',
    }
  }

  // Débutant → scroll (le plus naturel pour commencer)
  if (beginner) {
    return {
      mode: 'scroll',
      reason:
        'Le mode Scroll classique est idéal pour commencer. Vous progresserez naturellement vers des modes plus avancés.',
    }
  }

  // Par défaut → pacer
  return {
    mode: 'pacer',
    reason:
      'Le mode Pacer est un bon équilibre entre vitesse et compréhension pour votre profil.',
  }
}

/* ------------------------------------------------------------------ */
/* Phrases pour préférence explicite                                   */
/* ------------------------------------------------------------------ */

function reasonForPreference(pref: LearningPreference, mode: ReadingMode): string {
  switch (pref) {
    case 'read':
      return 'Mode lecture classique, selon votre préférence.'
    case 'listen':
      return 'Mode écoute, selon votre préférence. Laissez-vous porter par la voix.'
    case 'listen-read':
      return 'Mode Lire + Écouter, selon votre préférence. Double canal pour une meilleure assimilation.'
    case 'read-aloud':
      return 'Lecture à voix haute. Le mode Scroll vous laisse lire à votre rythme.'
    default:
      return `Mode ${mode} sélectionné.`
  }
}

/* ------------------------------------------------------------------ */
/* Préférence → mode (pour le sélecteur de mode du document)           */
/* ------------------------------------------------------------------ */

export function preferenceToDefaultMode(pref: LearningPreference): ReadingMode {
  if (pref === 'auto') return 'scroll'
  return PREFERENCE_MODE[pref]
}
