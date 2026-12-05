/**
 * Service d'export / import de toutes les données ReadMaster.
 *
 * L'export produit un fichier JSON contenant toutes les tables IndexedDB.
 * L'import restaure ces tables (avec option de fusionner ou remplacer).
 */
import { db } from './db'

/** Noms des tables dans l'ordre d'export. */
const TABLE_NAMES = [
  'settings',
  'documents',
  'positions',
  'sessions',
  'speedTests',
  'schulteResults',
  'visualExercises',
  'adaptivePrograms',
  'dailySessions',
  'flashcards',
  'userNotes',
  'studySessions',
  'gamification',
  'aiCache',
] as const

export interface BackupData {
  /** Version du format de sauvegarde. */
  version: 1
  /** Date ISO de l'export. */
  exportedAt: string
  /** Version de la base Dexie au moment de l'export. */
  dbVersion: number
  /** Données de chaque table. */
  tables: Record<string, unknown[]>
}

/* ------------------------------------------------------------------ */
/* Export                                                               */
/* ------------------------------------------------------------------ */

/** Exporte toutes les données en un objet BackupData. */
export async function exportAllData(): Promise<BackupData> {
  const tables: Record<string, unknown[]> = {}

  for (const name of TABLE_NAMES) {
    const table = db.table(name)
    tables[name] = await table.toArray()
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    dbVersion: db.verno,
    tables,
  }
}

/** Exporte et déclenche le téléchargement d'un fichier JSON. */
export async function downloadBackup(): Promise<void> {
  const data = await exportAllData()
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `readmaster-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/* ------------------------------------------------------------------ */
/* Import                                                              */
/* ------------------------------------------------------------------ */

export type ImportMode = 'replace' | 'merge'

export interface ImportResult {
  success: boolean
  tablesImported: string[]
  totalRecords: number
  errors: string[]
}

/** Valide la structure d'un fichier de sauvegarde. */
function validateBackup(data: unknown): data is BackupData {
  if (typeof data !== 'object' || data === null) return false
  const d = data as Record<string, unknown>
  if (d.version !== 1) return false
  if (typeof d.exportedAt !== 'string') return false
  if (typeof d.tables !== 'object' || d.tables === null) return false
  return true
}

/**
 * Importe des données depuis un objet BackupData.
 *
 * @param data   Les données parsées depuis le fichier JSON.
 * @param mode   'replace' efface les tables avant d'importer,
 *               'merge' ajoute/met à jour les enregistrements (put).
 */
export async function importData(
  data: BackupData,
  mode: ImportMode = 'replace',
): Promise<ImportResult> {
  const result: ImportResult = {
    success: false,
    tablesImported: [],
    totalRecords: 0,
    errors: [],
  }

  if (!validateBackup(data)) {
    result.errors.push('Le fichier de sauvegarde est invalide ou incompatible.')
    return result
  }

  for (const name of TABLE_NAMES) {
    const rows = data.tables[name]
    if (!Array.isArray(rows) || rows.length === 0) continue

    try {
      const table = db.table(name)

      if (mode === 'replace') {
        await table.clear()
      }

      // bulkPut fusionne (upsert) par clé primaire
      await table.bulkPut(rows)

      result.tablesImported.push(name)
      result.totalRecords += rows.length
    } catch (err) {
      result.errors.push(`Table "${name}" : ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  result.success = result.errors.length === 0
  return result
}

/**
 * Lit un fichier JSON sélectionné par l'utilisateur et importe les données.
 */
export async function importFromFile(
  file: File,
  mode: ImportMode = 'replace',
): Promise<ImportResult> {
  try {
    const text = await file.text()
    const data = JSON.parse(text) as BackupData
    return importData(data, mode)
  } catch (err) {
    return {
      success: false,
      tablesImported: [],
      totalRecords: 0,
      errors: [`Erreur de lecture : ${err instanceof Error ? err.message : String(err)}`],
    }
  }
}

/* ------------------------------------------------------------------ */
/* Statistiques rapides                                                */
/* ------------------------------------------------------------------ */

export interface DataStats {
  tables: { name: string; count: number }[]
  totalRecords: number
}

/** Compte le nombre d'enregistrements par table. */
export async function getDataStats(): Promise<DataStats> {
  const tables: { name: string; count: number }[] = []
  let total = 0

  for (const name of TABLE_NAMES) {
    const count = await db.table(name).count()
    tables.push({ name, count })
    total += count
  }

  return { tables, totalRecords: total }
}
