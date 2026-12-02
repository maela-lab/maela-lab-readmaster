export type ImportErrorCode =
  | 'unsupported' // extension / type non géré
  | 'empty' // aucun texte exploitable
  | 'scanned' // PDF image sans couche texte
  | 'corrupt' // fichier illisible / mal formé
  | 'encrypted' // PDF protégé par mot de passe ou EPUB avec DRM
  | 'too-large'

const MESSAGES: Record<ImportErrorCode, string> = {
  unsupported: 'Format non pris en charge. Formats acceptés : .txt, .pdf, .docx, .epub.',
  empty: 'Le document ne contient aucun texte exploitable.',
  scanned:
    "Ce PDF semble être un scan (images sans texte). Il faut d'abord le passer par un outil d'OCR, puis le réimporter.",
  corrupt: 'Le fichier est corrompu ou illisible : impossible d’en extraire le texte.',
  encrypted: 'Ce document est protégé (mot de passe ou DRM) et ne peut pas être lu.',
  'too-large': 'Fichier trop volumineux (limite : 50 Mo).',
}

export class ImportError extends Error {
  readonly code: ImportErrorCode
  constructor(code: ImportErrorCode, detail?: string) {
    super(detail ? `${MESSAGES[code]} (${detail})` : MESSAGES[code])
    this.name = 'ImportError'
    this.code = code
  }
}

export const MAX_FILE_SIZE = 50 * 1024 * 1024
