import { db } from '../db'
import type { Document, DocumentFormat, ID } from '../../types'
import { detectLanguage } from '../../utils/text'
import { ImportError, MAX_FILE_SIZE } from './errors'
import { buildDocument, type Extracted } from './structure'
import { extractDocx } from './extractors/docx'
import { extractEpub } from './extractors/epub'
import { extractPdf, type ProgressFn } from './extractors/pdf'
import { extractText, textToBlocks } from './extractors/text'

export { ImportError } from './errors'
export type { ProgressFn } from './extractors/pdf'

export const ACCEPTED_EXTENSIONS = ['txt', 'pdf', 'docx', 'epub'] as const
export const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.map((e) => `.${e}`).join(',')

const extOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''
const baseName = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()

async function save(extracted: Extracted, meta: { title: string; format: DocumentFormat; file?: File }): Promise<ID> {
  const textSample = extracted.blocks.slice(0, 200).map((b) => b.text).join(' ')
  const doc: Omit<Document, 'id'> = buildDocument(extracted, {
    title: (extracted.title || meta.title).trim() || 'Sans titre',
    format: meta.format,
    language: extracted.language || detectLanguage(textSample),
    originalFileName: meta.file?.name,
    fileSize: meta.file?.size,
  })
  return (await db.documents.add(doc as Document)) as ID
}

/** Importe un fichier (.txt, .pdf, .docx, .epub). Lève `ImportError` avec un message affichable. */
export async function importFile(file: File, onProgress?: ProgressFn): Promise<ID> {
  const ext = extOf(file.name)
  if (file.size > MAX_FILE_SIZE) throw new ImportError('too-large')
  if (file.size === 0) throw new ImportError('empty', 'fichier vide')
  if (ext === 'doc') throw new ImportError('unsupported', 'ancien format .doc : enregistrez-le en .docx')
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) throw new ImportError('unsupported')

  onProgress?.({ stage: 'Extraction du texte…' })
  try {
    let extracted: Extracted
    switch (ext) {
      case 'pdf':
        extracted = await extractPdf(file, onProgress)
        break
      case 'docx':
        extracted = await extractDocx(file)
        break
      case 'epub':
        extracted = await extractEpub(file)
        break
      default:
        extracted = await extractText(file)
    }
    onProgress?.({ stage: 'Analyse et enregistrement…' })
    return await save(extracted, { title: baseName(file.name), format: ext as DocumentFormat, file })
  } catch (e) {
    if (e instanceof ImportError) throw e
    throw new ImportError('corrupt', e instanceof Error ? e.message : undefined)
  }
}

/** Importe un texte collé. Sans titre, on prend les premiers mots. */
export async function importPastedText(text: string, title?: string): Promise<ID> {
  const blocks = textToBlocks(text)
  const firstWords = text.trim().split(/\s+/).slice(0, 7).join(' ')
  return save({ blocks }, { title: title?.trim() || (firstWords ? firstWords + '…' : 'Texte collé'), format: 'paste' })
}
