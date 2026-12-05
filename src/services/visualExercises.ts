/**
 * Service pour les exercices visuels.
 * Données, génération de niveaux, sauvegarde et historique.
 */
import { db } from './db'
import type { VisualExerciseResult, VisualExerciseType } from '../types/types'

/* ================================================================== */
/*  BANQUE DE MOTS FRANÇAIS                                           */
/* ================================================================== */

const WORDS_SIMPLE = [
  'chat', 'arbre', 'livre', 'porte', 'soleil', 'table', 'fleur', 'route',
  'maison', 'école', 'matin', 'nuit', 'ciel', 'terre', 'mer', 'lac',
  'vent', 'pluie', 'neige', 'feu', 'pierre', 'herbe', 'oiseau', 'poisson',
  'chien', 'lune', 'étoile', 'jardin', 'forêt', 'rivière', 'montagne',
  'chapeau', 'cuisine', 'musique', 'couleur', 'lumière', 'sourire', 'voyage',
  'silence', 'courage', 'bonheur', 'histoire', 'saison', 'visage', 'parole',
  'chemin', 'regard', 'pensée', 'rêve', 'espoir',
]

const WORDS_MEDIUM = [
  'bibliothèque', 'ordinateur', 'développement', 'environnement', 'architecture',
  'connaissance', 'apprentissage', 'philosophie', 'mathématiques', 'technologie',
  'communication', 'intelligence', 'organisation', 'transformation', 'imagination',
  'extraordinaire', 'responsabilité', 'compréhension', 'administration', 'construction',
  'photographie', 'économique', 'scientifique', 'démocratique', 'international',
]

const WORD_GROUPS = [
  'le petit chat', 'une grande maison', 'bonne journée', 'tout le monde',
  'en même temps', 'de plus en plus', 'par exemple', 'au fur et à mesure',
  'bien entendu', 'c\'est-à-dire', 'il fait beau', 'sans aucun doute',
  'la vie quotidienne', 'le monde entier', 'quelque chose', 'un point de vue',
  'à la fin', 'tout à coup', 'en ce moment', 'dans la nature',
  'le soleil brille', 'une belle histoire', 'pas du tout', 'au premier abord',
  'le temps passe', 'une idée nouvelle', 'l\'esprit critique', 'la force intérieure',
]

/* ================================================================== */
/*  TEXTES POUR DÉTECTION RAPIDE                                      */
/* ================================================================== */

const DETECTION_TEXTS = [
  `La forêt s'étendait à perte de vue, ses arbres immenses formant une voûte verte au-dessus du sentier. Le vent soufflait doucement à travers les branches, faisant danser les feuilles dans la lumière du matin. Un ruisseau coulait quelque part au loin, son murmure se mêlant au chant des oiseaux. Le promeneur avançait d'un pas régulier, respirant l'air frais et parfumé de la nature sauvage. Les rayons du soleil perçaient la canopée par endroits, créant des taches lumineuses sur le sol couvert de mousse.`,

  `Le marché du village s'animait chaque samedi matin. Les marchands installaient leurs étals colorés dès l'aube, étalant fruits, légumes, fromages et pains frais. L'odeur du café se mêlait à celle des croissants dorés du boulanger. Les habitants venaient faire leurs courses, discutant entre eux de la pluie et du beau temps. Les enfants couraient entre les stands, attirés par les bonbons et les jouets artisanaux. C'était un moment de convivialité que personne ne voulait manquer.`,

  `L'astronomie fascine l'humanité depuis la nuit des temps. Les premières civilisations observaient déjà le ciel nocturne, cherchant à comprendre le mouvement des étoiles et des planètes. Aujourd'hui, grâce aux télescopes modernes et aux sondes spatiales, nous explorons des galaxies situées à des milliards d'années-lumière. Chaque découverte soulève de nouvelles questions sur l'origine de l'univers, la nature du temps et l'existence possible d'autres formes de vie dans le cosmos infini.`,

  `La cuisine française est reconnue dans le monde entier pour sa richesse et sa diversité. Des terroirs variés produisent des ingrédients exceptionnels qui font la renommée de la gastronomie nationale. Chaque région possède ses spécialités, ses traditions culinaires transmises de génération en génération. Le repas est un moment de partage, de plaisir et de convivialité. Les chefs étoilés comme les cuisiniers amateurs contribuent à faire vivre ce patrimoine immatériel de l'humanité.`,
]

/* ================================================================== */
/*  NIVEAUX PROGRESSIFS                                               */
/* ================================================================== */

/* --- Flash --- */
export interface FlashLevel {
  level: number
  label: string
  /** Nombre d'éléments à afficher. */
  itemCount: number
  /** Durée d'affichage en ms. */
  displayMs: number
  /** Afficher des mots simples, groupes, ou mots longs. */
  pool: 'simple' | 'groups' | 'medium'
}

export const FLASH_LEVELS: FlashLevel[] = [
  { level: 1, label: 'Découverte',    itemCount: 1, displayMs: 1200, pool: 'simple' },
  { level: 2, label: 'Initiation',    itemCount: 1, displayMs: 800,  pool: 'simple' },
  { level: 3, label: 'Deux mots',     itemCount: 2, displayMs: 1000, pool: 'simple' },
  { level: 4, label: 'Rapide',        itemCount: 2, displayMs: 600,  pool: 'simple' },
  { level: 5, label: 'Groupes',       itemCount: 1, displayMs: 1000, pool: 'groups' },
  { level: 6, label: 'Groupes vite',  itemCount: 1, displayMs: 600,  pool: 'groups' },
  { level: 7, label: 'Mots longs',    itemCount: 2, displayMs: 800,  pool: 'medium' },
  { level: 8, label: 'Trois mots',    itemCount: 3, displayMs: 800,  pool: 'simple' },
  { level: 9, label: 'Expert',        itemCount: 3, displayMs: 500,  pool: 'medium' },
  { level: 10, label: 'Maître',       itemCount: 4, displayMs: 400,  pool: 'simple' },
]

/** Tire N éléments aléatoires sans remplacement. */
function pickRandom<T>(arr: T[], n: number): T[] {
  const copy = [...arr]
  const result: T[] = []
  for (let i = 0; i < n && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length)
    result.push(copy.splice(idx, 1)[0])
  }
  return result
}

export function generateFlashItems(level: FlashLevel): string[] {
  const pool =
    level.pool === 'groups' ? WORD_GROUPS :
    level.pool === 'medium' ? WORDS_MEDIUM :
    WORDS_SIMPLE
  return pickRandom(pool, level.itemCount)
}

/* --- Vision périphérique --- */
export interface PeripheralLevel {
  level: number
  label: string
  /** Nombre de colonnes de chaque côté. */
  columns: number
  /** Largeur approximative en caractères par colonne. */
  colWidthCh: number
  /** Nombre de lignes. */
  rows: number
  /** Durée d'affichage en ms. */
  displayMs: number
}

export const PERIPHERAL_LEVELS: PeripheralLevel[] = [
  { level: 1, label: 'Étroit',       columns: 1, colWidthCh: 6,  rows: 5, displayMs: 3000 },
  { level: 2, label: 'Normal',       columns: 1, colWidthCh: 10, rows: 5, displayMs: 2500 },
  { level: 3, label: 'Élargi',       columns: 2, colWidthCh: 8,  rows: 6, displayMs: 2500 },
  { level: 4, label: 'Large',        columns: 2, colWidthCh: 12, rows: 6, displayMs: 2000 },
  { level: 5, label: 'Très large',   columns: 3, colWidthCh: 10, rows: 7, displayMs: 2000 },
  { level: 6, label: 'Expert',       columns: 3, colWidthCh: 14, rows: 8, displayMs: 1500 },
]

export function generatePeripheralWords(level: PeripheralLevel): string[][] {
  const totalCols = level.columns * 2 + 1 // colonnes gauche + centre + droite
  const rows: string[][] = []
  for (let r = 0; r < level.rows; r++) {
    const row = pickRandom(WORDS_SIMPLE, totalCols)
    rows.push(row)
  }
  return rows
}

/* --- Détection rapide --- */
export interface DetectionLevel {
  level: number
  label: string
  /** Temps en secondes pour trouver le mot. */
  timeLimitSec: number
  /** Nombre de mots cibles à trouver. */
  targetCount: number
}

export const DETECTION_LEVELS: DetectionLevel[] = [
  { level: 1, label: 'Facile',      timeLimitSec: 30, targetCount: 1 },
  { level: 2, label: 'Normal',      timeLimitSec: 20, targetCount: 1 },
  { level: 3, label: 'Multi-cible', timeLimitSec: 30, targetCount: 2 },
  { level: 4, label: 'Rapide',      timeLimitSec: 15, targetCount: 1 },
  { level: 5, label: 'Expert',      timeLimitSec: 15, targetCount: 2 },
  { level: 6, label: 'Maître',      timeLimitSec: 10, targetCount: 2 },
]

export interface DetectionChallenge {
  text: string
  words: string[]
  targets: string[]
  /** Index de chaque occurrence des cibles dans words. */
  targetIndices: number[]
}

export function generateDetectionChallenge(level: DetectionLevel): DetectionChallenge {
  const text = DETECTION_TEXTS[Math.floor(Math.random() * DETECTION_TEXTS.length)]
  const words = text.split(/\s+/)
  // Choisir des mots cibles parmi les mots réels du texte (longueur ≥ 4)
  const eligible = [...new Set(words.map(w => w.replace(/[.,;:!?'"()«»]/g, '').toLowerCase()).filter(w => w.length >= 4))]
  const targets = pickRandom(eligible, level.targetCount)
  const targetIndices: number[] = []
  words.forEach((w, i) => {
    const clean = w.replace(/[.,;:!?'"()«»]/g, '').toLowerCase()
    if (targets.includes(clean)) targetIndices.push(i)
  })
  return { text, words, targets, targetIndices }
}

/* --- Anti-régression --- */
export interface AntiRegressionLevel {
  level: number
  label: string
  /** Vitesse en mots/min. */
  wpm: number
  /** Mode de masquage. */
  maskMode: 'fade' | 'blur'
  /** Nombre de mots du passage. */
  wordCount: number
}

export const ANTI_REGRESSION_LEVELS: AntiRegressionLevel[] = [
  { level: 1, label: 'Lent',       wpm: 150, maskMode: 'fade', wordCount: 60 },
  { level: 2, label: 'Modéré',     wpm: 200, maskMode: 'fade', wordCount: 80 },
  { level: 3, label: 'Normal',     wpm: 250, maskMode: 'blur', wordCount: 80 },
  { level: 4, label: 'Rapide',     wpm: 300, maskMode: 'blur', wordCount: 100 },
  { level: 5, label: 'Expert',     wpm: 400, maskMode: 'blur', wordCount: 120 },
  { level: 6, label: 'Maître',     wpm: 500, maskMode: 'fade', wordCount: 150 },
]

/** Passage de texte pour l'exercice anti-régression. */
export function getAntiRegressionText(wordCount: number): { text: string; words: string[] } {
  // Concaténer les textes et prendre le nombre de mots voulu
  const all = DETECTION_TEXTS.join(' ')
  const words = all.split(/\s+/).slice(0, wordCount)
  return { text: words.join(' '), words }
}

/* ================================================================== */
/*  PERSISTANCE                                                       */
/* ================================================================== */

export async function saveVisualResult(
  exercise: VisualExerciseType,
  level: number,
  score: number,
  timeSec: number,
  details?: Record<string, unknown>,
): Promise<number> {
  const result: VisualExerciseResult = {
    exercise,
    level,
    score,
    timeSec,
    details,
    createdAt: Date.now(),
  }
  return (await db.visualExercises.add(result)) as number
}

export async function getExerciseHistory(
  exercise: VisualExerciseType,
): Promise<VisualExerciseResult[]> {
  return db.visualExercises
    .where('exercise')
    .equals(exercise)
    .reverse()
    .sortBy('createdAt')
}

export async function getBestLevel(exercise: VisualExerciseType): Promise<number> {
  const all = await db.visualExercises
    .where('exercise')
    .equals(exercise)
    .toArray()
  if (all.length === 0) return 1
  // Meilleur niveau atteint avec un score ≥ 70
  const passed = all.filter(r => r.score >= 70)
  if (passed.length === 0) return 1
  const maxLevel = Math.max(...passed.map(r => r.level))
  return maxLevel + 1 // proposer le prochain niveau
}
