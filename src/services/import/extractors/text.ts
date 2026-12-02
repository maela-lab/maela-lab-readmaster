import { ImportError } from '../errors'
import type { Block, Extracted } from '../structure'

/** Décode un fichier texte : UTF-8 strict, sinon Windows-1252. Refuse les binaires. */
export function decodeText(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  const probe = bytes.subarray(0, 8192)
  let nul = 0
  for (const b of probe) if (b === 0) nul++
  if (nul > 0) {
    // UTF-16 avec BOM : on le gère, sinon c'est un binaire
    if (probe[0] === 0xff && probe[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
    if (probe[0] === 0xfe && probe[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
    throw new ImportError('corrupt', 'contenu binaire')
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

const HEADING_LINE =
  /^(chapitre|partie|livre|tome|prologue|épilogue|epilogue|préface|preface|introduction|conclusion|chapter|part)\b[^\n]{0,70}$/i

/** Texte brut → blocs (paragraphes séparés par une ligne vide, titres de chapitres détectés). */
export function textToBlocks(raw: string): Block[] {
  const text = raw.replace(/\r\n?/g, '\n').replace(/\u0000/g, '')
  let chunks = text.split(/\n[ \t]*\n+/)
  // aucun saut de paragraphe : on considère chaque ligne comme un paragraphe
  if (chunks.length < 2 && text.split('\n').length > 3) chunks = text.split('\n')

  const blocks: Block[] = []
  for (const chunk of chunks) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) continue
    // Markdown : « # Titre »
    const md = /^(#{1,6})\s+(.+)$/.exec(lines[0])
    if (md && lines.length === 1) {
      blocks.push({ type: 'heading', level: md[1].length, text: md[2] })
    } else if (lines.length === 1 && HEADING_LINE.test(lines[0])) {
      blocks.push({ type: 'heading', level: 1, text: lines[0] })
    } else {
      // retours à la ligne « durs » à l'intérieur d'un paragraphe → espaces ; coupures de mots « mot-\nsuite »
      const joined = lines.reduce((acc, l) => (/[A-Za-zÀ-ÿ]-$/.test(acc) && /^[a-zà-ÿ]/.test(l) ? acc.slice(0, -1) + l : acc + ' ' + l))
      blocks.push({ type: 'paragraph', text: joined })
    }
  }
  return blocks
}

export async function extractText(file: File): Promise<Extracted> {
  const raw = decodeText(await file.arrayBuffer())
  return { blocks: textToBlocks(raw) }
}
