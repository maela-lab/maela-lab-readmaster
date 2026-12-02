import { db } from './db'
import type { ID } from '../types'
import { importPastedText } from './import'

export async function deleteDocument(id: ID): Promise<void> {
  await db.transaction('rw', db.documents, db.positions, db.sessions, async () => {
    await db.documents.delete(id)
    await db.positions.where('documentId').equals(id).delete()
    await db.sessions.where('documentId').equals(id).delete()
  })
}

export async function toggleFavorite(id: ID): Promise<void> {
  const d = await db.documents.get(id)
  if (d) await db.documents.update(id, { favorite: !d.favorite, updatedAt: Date.now() })
}

export const SAMPLE_TEXT =
  "La lecture rapide ne consiste pas à survoler le texte : elle consiste à réduire les retours en arrière, " +
  "à élargir l'empan visuel et à garder une vitesse régulière. Ce texte d'exemple sert uniquement à tester " +
  "l'application. Vous pouvez le supprimer et importer vos propres documents."

export async function addSampleDocument(): Promise<ID> {
  return importPastedText(Array(6).fill(SAMPLE_TEXT).join('\n\n'), "Texte d'exemple")
}
