import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { File } from 'node:buffer'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { db } from '../db'
import { importFile, importPastedText, ImportError } from './index'
import { computeReadability, countSyllables } from '../../utils/readability'

const fx = (name: string) => {
  const buf = readFileSync(join(__dirname, '../../../tests/fixtures', name))
  const file = new File([buf], name)
  // jsdom et Node n'ont pas le même ArrayBuffer (instanceof échoue pour JSZip) : on renvoie celui de jsdom.
  // Dans un vrai navigateur, File.arrayBuffer() renvoie directement le bon type.
  file.arrayBuffer = async () => new Uint8Array(buf).buffer
  return file as unknown as globalThis.File
}

beforeAll(async () => {
  // PDF.js en Node : worker via fichier local (en navigateur c'est Vite qui fournit l'URL)
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(join(process.cwd(), 'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs')).href
})

const get = async (id: number) => (await db.documents.get(id))!

describe('lisibilité (Kandel-Moles)', () => {
  it('compte les syllabes françaises', () => {
    expect(countSyllables('chat')).toBe(1)
    expect(countSyllables('table')).toBe(1) // e muet final
    expect(countSyllables('maison')).toBe(2)
    expect(countSyllables('extraordinaire')).toBeGreaterThanOrEqual(4) // heuristique : les hiatus (« ao ») sont sous-comptés
  })
  it('un texte simple est plus facile qu’un texte soutenu', () => {
    const easy = computeReadability('Le chat dort. Il fait beau. Marie rit. Le feu brûle.')
    const hard = computeReadability(
      "L'évaluation systématique des paramètres environnementaux conditionne l'entreprise de toute ascension significative, notamment lorsque les circonstances deviennent défavorables.",
    )
    expect(easy.score).toBeGreaterThan(hard.score)
    expect(easy.level).toMatch(/easy/)
  })
})

describe('texte', () => {
  it('importe un .txt avec chapitres, pages et paragraphes', async () => {
    const d = await get(await importFile(fx('fr.txt')))
    expect(d.format).toBe('txt')
    expect(d.chapters.map((c) => c.title)).toEqual(['Chapitre 1', 'Chapitre 2', 'Chapitre 3'])
    expect(d.wordCount).toBeGreaterThan(80)
    expect(d.estimatedMinutes).toBeCloseTo(d.wordCount / 230, 1)
    expect(d.paragraphStarts.length).toBeGreaterThanOrEqual(9)
    expect(d.pages.at(-1)!.endWord).toBe(d.wordCount)
    expect(d.language).toBe('fr')
  })
  it('décode le Windows-1252', async () => {
    const d = await get(await importFile(fx('latin1.txt')))
    expect(d.content).toContain('Été à Genève')
  })
  it('refuse un fichier binaire', async () => {
    await expect(importFile(fx('binary.txt'))).rejects.toMatchObject({ code: 'corrupt' })
  })
  it('texte collé : titre par défaut et refus du vide', async () => {
    const d = await get(await importPastedText('Un deux trois quatre cinq six sept huit neuf dix.'))
    expect(d.title).toBe('Un deux trois quatre cinq six sept…')
    expect(d.format).toBe('paste')
    await expect(importPastedText('   \n\n  ')).rejects.toMatchObject({ code: 'empty' })
  })
  it('les pages font ~300 mots', async () => {
    const big = Array.from({ length: 40 }, (_, i) => `Paragraphe ${i} ` + 'mot '.repeat(80)).join('\n\n')
    const d = await get(await importPastedText(big, 'Gros'))
    expect(d.pages.length).toBeGreaterThan(8)
    for (const p of d.pages.slice(0, -1)) expect(p.endWord - p.startWord).toBeLessThanOrEqual(460)
  })
})

describe('docx', () => {
  it('extrait titres et paragraphes', async () => {
    const d = await get(await importFile(fx('book.docx')))
    expect(d.format).toBe('docx')
    expect(d.chapters.map((c) => c.title)).toEqual(['Chapitre 1', 'Chapitre 2', 'Chapitre 3'])
    expect(d.content).toContain('Marie ouvrit la fenêtre')
  })
  it('docx corrompu', async () => {
    await expect(importFile(fx('corrupt.docx'))).rejects.toMatchObject({ code: 'corrupt' })
  })
})

describe('epub', () => {
  it('extrait métadonnées et chapitres (la couverture vide est ignorée)', async () => {
    const d = await get(await importFile(fx('book.epub')))
    expect(d.title).toBe('Les Trois Jours')
    expect(d.author).toBe('B. Martin')
    expect(d.chapters.map((c) => c.title)).toEqual(['Le départ', 'La montagne', 'Le soir'])
    expect(d.chapters[1].startWord).toBeGreaterThan(d.chapters[0].startWord)
  })
  it('epub corrompu et epub avec DRM', async () => {
    await expect(importFile(fx('corrupt.epub'))).rejects.toMatchObject({ code: 'corrupt' })
    await expect(importFile(fx('drm.epub'))).rejects.toMatchObject({ code: 'encrypted' })
  })
})

describe('pdf', () => {
  it('extrait le texte, recolle césures et pages, lit le plan et les métadonnées', async () => {
    const d = await get(await importFile(fx('text.pdf')))
    expect(d.title).toBe('Guide de montagne')
    expect(d.author).toBe('A. Dupont')
    expect(d.content).toContain('sur la vallée') // « val-\nlée » recollé
    expect(d.content).toContain('car la route etait longue et le temps incertain') // paragraphe coupé entre p.1 et p.2
    expect(d.content).not.toMatch(/(^|\n\n)[123](\n\n|$)/) // numéros de page retirés
    expect(d.content).toMatch(/^Chapitre un\n\nLe matin/) // titre séparé du paragraphe
    expect(d.chapters.map((c) => c.title)).toEqual(['Chapitre un', 'Chapitre deux'])
  })
  it('PDF scanné → erreur explicite', async () => {
    const err = await importFile(fx('scanned.pdf')).catch((e) => e)
    expect(err).toBeInstanceOf(ImportError)
    expect(err.code).toBe('scanned')
    expect(err.message).toMatch(/OCR/)
  })
  it('PDF protégé, corrompu, ou faux PDF', async () => {
    await expect(importFile(fx('encrypted.pdf'))).rejects.toMatchObject({ code: 'encrypted' })
    await expect(importFile(fx('corrupt.pdf'))).rejects.toMatchObject({ code: 'corrupt' })
    await expect(importFile(fx('fake.pdf'))).rejects.toMatchObject({ code: 'corrupt' })
  })
})

describe('validation', () => {
  it('extension inconnue, .doc, fichier vide', async () => {
    await expect(importFile(new File(['x'], 'a.xyz') as never)).rejects.toMatchObject({ code: 'unsupported' })
    await expect(importFile(new File(['x'], 'a.doc') as never)).rejects.toMatchObject({ code: 'unsupported' })
    await expect(importFile(new File([], 'a.txt') as never)).rejects.toMatchObject({ code: 'empty' })
  })
})
