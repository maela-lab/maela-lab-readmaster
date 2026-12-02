import Dexie, { type EntityTable } from 'dexie'
import type { Document, ReadingPosition, Session, Settings } from '../types'
import { deriveFromContent } from './import/structure'

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  theme: 'system',
  language: 'fr',
  reader: {
    mode: 'scroll',
    wpm: 300,
    wordsPerChunk: 1,
    fontFamily: 'serif',
    fontSize: 20,
    lineHeight: 1.7,
    maxWidthCh: 68,
    highlightFocusLetter: true,
    smartPacing: true,
    rampUpSeconds: 10,
  },
  training: {
    dailyGoalMinutes: 15,
    targetWpm: 450,
    minComprehension: 0.8,
  },
  ui: { showLibrary: true, showSidePanel: true },
  updatedAt: 0,
}

class ReadMasterDB extends Dexie {
  documents!: EntityTable<Document, 'id'>
  positions!: EntityTable<ReadingPosition, 'id'>
  sessions!: EntityTable<Session, 'id'>
  settings!: EntityTable<Settings, 'id'>

  constructor() {
    super('readmaster')
    this.version(1).stores({
      documents: '++id, title, status, favorite, addedAt, updatedAt, lastOpenedAt, *tags',
      positions: '++id, &documentId, updatedAt',
      sessions: '++id, kind, documentId, startedAt, exercise',
      settings: 'id',
    })
    // v2 : pages, paragraphes, lisibilité et temps estimé. Les documents de l'étape 1
    // n'ont pas ces champs : on les recalcule à partir du texte.
    this.version(2)
      .stores({
        documents: '++id, title, status, favorite, addedAt, updatedAt, lastOpenedAt, *tags',
        positions: '++id, &documentId, updatedAt',
        sessions: '++id, kind, documentId, startedAt, exercise',
        settings: 'id',
      })
      .upgrade((tx) =>
        tx
          .table('documents')
          .toCollection()
          .modify((doc: Document) => {
            if (!doc.pages) Object.assign(doc, deriveFromContent(doc.content))
          }),
      )
  }
}

export const db = new ReadMasterDB()

/** Retourne les réglages (et les crée au premier lancement). */
export async function loadSettings(): Promise<Settings> {
  const existing = await db.settings.get('main')
  if (existing) {
    // fusion pour absorber de futurs nouveaux champs
    return {
      ...DEFAULT_SETTINGS,
      ...existing,
      reader: { ...DEFAULT_SETTINGS.reader, ...existing.reader },
      training: { ...DEFAULT_SETTINGS.training, ...existing.training },
      ui: { ...DEFAULT_SETTINGS.ui, ...existing.ui },
    }
  }
  const initial = { ...DEFAULT_SETTINGS, updatedAt: Date.now() }
  await db.settings.put(initial)
  return initial
}

export async function saveSettings(s: Settings): Promise<void> {
  await db.settings.put({ ...s, updatedAt: Date.now() })
}
