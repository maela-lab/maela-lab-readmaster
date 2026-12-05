/**
 * Service pour les Tables de Schulte.
 * Génération de grilles, sauvegarde et consultation des résultats.
 */
import { db } from './db'
import type { SchulteGridSize, SchulteResult } from '../types/types'

/* ------------------------------------------------------------------ */
/*  Génération de grille (Fisher-Yates shuffle)                       */
/* ------------------------------------------------------------------ */

/** Retourne un tableau de 1..n² mélangé aléatoirement. */
export function generateGrid(size: SchulteGridSize): number[] {
  const total = size * size
  const arr = Array.from({ length: total }, (_, i) => i + 1)
  // Fisher-Yates (Durstenfeld) shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/* ------------------------------------------------------------------ */
/*  Persistance                                                       */
/* ------------------------------------------------------------------ */

/** Sauvegarde un résultat de session Schulte. */
export async function saveResult(
  gridSize: SchulteGridSize,
  timeSec: number,
  errors: number,
): Promise<number> {
  const result: SchulteResult = {
    gridSize,
    timeSec,
    errors,
    createdAt: Date.now(),
  }
  return (await db.schulteResults.add(result)) as number
}

/** Historique complet pour une taille donnée, du plus récent au plus ancien. */
export async function getHistory(
  gridSize: SchulteGridSize,
): Promise<SchulteResult[]> {
  return db.schulteResults
    .where('gridSize')
    .equals(gridSize)
    .reverse()
    .sortBy('createdAt')
}

/** Historique toutes tailles confondues (récent → ancien). */
export async function getAllHistory(): Promise<SchulteResult[]> {
  return db.schulteResults.orderBy('createdAt').reverse().toArray()
}

/** Meilleur temps (record) pour chaque taille jouée. */
export async function getRecords(): Promise<
  Record<SchulteGridSize, SchulteResult | undefined>
> {
  const all = await db.schulteResults.toArray()
  const map: Record<number, SchulteResult | undefined> = {}
  for (const r of all) {
    const best = map[r.gridSize]
    if (!best || r.timeSec < best.timeSec) {
      map[r.gridSize] = r
    }
  }
  return map as Record<SchulteGridSize, SchulteResult | undefined>
}

/** Record pour une taille précise. */
export async function getRecord(
  gridSize: SchulteGridSize,
): Promise<SchulteResult | undefined> {
  const history = await getHistory(gridSize)
  if (history.length === 0) return undefined
  return history.reduce((best, r) => (r.timeSec < best.timeSec ? r : best))
}
