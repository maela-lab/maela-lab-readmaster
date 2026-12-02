/**
 * Modèle de données complet de ReadMaster.
 * Les dates sont stockées en timestamps (ms depuis epoch) pour faciliter
 * le tri et les index IndexedDB.
 */

export type ID = number
export type Timestamp = number

/* ------------------------------------------------------------------ */
/* Documents                                                           */
/* ------------------------------------------------------------------ */

export type DocumentFormat = 'txt' | 'md' | 'html' | 'epub' | 'pdf' | 'docx' | 'paste' | 'url'

/** Niveaux de lisibilité (échelle de Kandel & Moles, adaptation française de Flesch). */
export type ReadabilityLevel =
  | 'very-easy'
  | 'easy'
  | 'fairly-easy'
  | 'standard'
  | 'fairly-hard'
  | 'hard'
  | 'very-hard'

export interface Readability {
  /** Score 0..100 (plus c'est haut, plus c'est facile) */
  score: number
  level: ReadabilityLevel
  sentenceCount: number
  /** Mots par phrase */
  avgSentenceLength: number
  /** Syllabes par mot */
  avgSyllablesPerWord: number
}

/** Page « logique » (≈300 mots) : bornes en index de mots, fin exclue. */
export interface PageRange {
  startWord: number
  endWord: number
}

export type DocumentStatus = 'new' | 'reading' | 'finished' | 'archived'

export interface Chapter {
  id: string
  title: string
  /** Index du premier mot du chapitre dans le document */
  startWord: number
}

export interface Document {
  id?: ID
  title: string
  author?: string
  format: DocumentFormat
  language: string // code BCP-47, ex. "fr"
  /** Texte brut complet (la tokenisation est faite à la volée) */
  content: string
  wordCount: number
  charCount: number
  chapters: Chapter[]
  /** Index du premier mot de chaque paragraphe (le contenu sépare les paragraphes par une ligne vide) */
  paragraphStarts: number[]
  pages: PageRange[]
  /** Temps de lecture estimé (minutes) à 230 mots/min */
  estimatedMinutes: number
  readability: Readability
  originalFileName?: string
  fileSize?: number
  /** Avertissements non bloquants rencontrés à l'import */
  importWarnings?: string[]
  tags: string[]
  coverDataUrl?: string
  sourceUrl?: string
  status: DocumentStatus
  favorite: boolean
  /** Progression 0..1, dénormalisée depuis `positions` pour l'affichage en liste */
  progress: number
  addedAt: Timestamp
  updatedAt: Timestamp
  lastOpenedAt?: Timestamp
}

/* ------------------------------------------------------------------ */
/* Positions de lecture                                                */
/* ------------------------------------------------------------------ */

export interface Bookmark {
  id: string
  wordIndex: number
  label?: string
  createdAt: Timestamp
}

export interface Highlight {
  id: string
  startWord: number
  endWord: number
  color: 'yellow' | 'green' | 'blue' | 'pink'
  note?: string
  createdAt: Timestamp
}

export interface ReadingPosition {
  id?: ID
  documentId: ID
  /** Index du mot courant */
  wordIndex: number
  chapterId?: string
  bookmarks: Bookmark[]
  highlights: Highlight[]
  updatedAt: Timestamp
}

/* ------------------------------------------------------------------ */
/* Sessions (lecture + entraînement)                                   */
/* ------------------------------------------------------------------ */

export type SessionKind = 'reading' | 'training'

export type ReadingMode =
  | 'scroll' // texte classique avec défilement
  | 'rsvp' // mot par mot (Rapid Serial Visual Presentation)
  | 'chunk' // groupes de mots
  | 'pacer' // guide visuel qui parcourt le texte

export type TrainingExerciseType =
  | 'speed-ramp' // montée progressive de la vitesse
  | 'peripheral' // élargissement du champ visuel (tables de Schulte, etc.)
  | 'chunking' // lecture par groupes de mots
  | 'comprehension' // lecture + QCM
  | 'flash' // flash de mots / nombres

export interface ComprehensionAnswer {
  questionId: string
  chosenIndex: number
  correct: boolean
}

export interface Session {
  id?: ID
  kind: SessionKind
  documentId?: ID
  mode: ReadingMode
  exercise?: TrainingExerciseType
  startedAt: Timestamp
  endedAt?: Timestamp
  /** Durée active en secondes (hors pauses) */
  durationSec: number
  wordsRead: number
  startWord?: number
  endWord?: number
  /** Mots par minute moyen sur la session */
  avgWpm: number
  peakWpm?: number
  /** Score de compréhension 0..1 si un test a été passé */
  comprehension?: number
  answers?: ComprehensionAnswer[]
  pauses: number
}

/* ------------------------------------------------------------------ */
/* Réglages                                                            */
/* ------------------------------------------------------------------ */

export type ThemeMode = 'light' | 'dark' | 'system'

export interface Settings {
  /** Clé unique : une seule ligne "main" */
  id: 'main'
  theme: ThemeMode
  language: string
  reader: {
    mode: ReadingMode
    wpm: number
    wordsPerChunk: number
    fontFamily: 'serif' | 'sans' | 'mono' | 'dyslexic'
    fontSize: number // px
    lineHeight: number
    maxWidthCh: number
    highlightFocusLetter: boolean
    /** Allonge la pause sur la ponctuation / mots longs */
    smartPacing: boolean
    rampUpSeconds: number
  }
  training: {
    dailyGoalMinutes: number
    targetWpm: number
    minComprehension: number // 0..1
  }
  ui: {
    showLibrary: boolean
    showSidePanel: boolean
  }
  updatedAt: Timestamp
}

/* ------------------------------------------------------------------ */
/* Statistiques (valeurs calculées, non persistées)                    */
/* ------------------------------------------------------------------ */

export interface DailyStat {
  date: string // YYYY-MM-DD
  minutes: number
  words: number
  avgWpm: number
  avgComprehension?: number
  sessions: number
}

export interface StatsSummary {
  totalWords: number
  totalMinutes: number
  totalSessions: number
  documentsFinished: number
  avgWpm: number
  bestWpm: number
  avgComprehension?: number
  currentStreakDays: number
  longestStreakDays: number
}
