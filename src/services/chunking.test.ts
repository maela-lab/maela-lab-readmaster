import { describe, it, expect } from 'vitest'
import { chunkWords, type Chunk } from './chunking'

/** Helper : convertit les chunks en tableaux de mots pour faciliter les assertions. */
function toGroups(words: string[], chunks: Chunk[]): string[][] {
  return chunks.map((c) => words.slice(c.start, c.start + c.length))
}

describe('chunkWords', () => {
  it('retourne un tableau vide pour une liste vide', () => {
    expect(chunkWords([], 3)).toEqual([])
  })

  it('regroupe déterminant + nom', () => {
    const words = ['Le', 'chat', 'mange']
    const groups = toGroups(words, chunkWords(words, 3))
    expect(groups[0]).toEqual(['Le', 'chat'])
    // « mange » est un mot isolé
    expect(groups[1]).toEqual(['mange'])
  })

  it('regroupe déterminant + adjectif + nom (maxSize ≥ 3)', () => {
    const words = ['une', 'grande', 'maison']
    const groups = toGroups(words, chunkWords(words, 3))
    // Les 3 mots doivent former un seul chunk
    expect(groups[0]).toEqual(['une', 'grande', 'maison'])
  })

  it('respecte maxSize en tronquant les chunks', () => {
    const words = ['une', 'très', 'grande', 'maison', 'rouge']
    const groups = toGroups(words, chunkWords(words, 2))
    // maxSize = 2, donc det+adj max 2 mots
    expect(groups[0].length).toBeLessThanOrEqual(2)
  })

  it('regroupe préposition + déterminant + nom', () => {
    const words = ['dans', 'la', 'ville']
    const groups = toGroups(words, chunkWords(words, 4))
    expect(groups[0]).toEqual(['dans', 'la', 'ville'])
  })

  it('préposition seule en fin de texte reste isolée', () => {
    const words = ['de']
    const groups = toGroups(words, chunkWords(words, 3))
    expect(groups[0]).toEqual(['de'])
  })

  it('les mots isolés (verbes, etc.) forment des chunks de 1', () => {
    const words = ['courir', 'vite']
    const groups = toGroups(words, chunkWords(words, 3))
    expect(groups.length).toBe(2)
    expect(groups[0]).toEqual(['courir'])
    expect(groups[1]).toEqual(['vite'])
  })

  it('couvre tous les mots sans trous ni chevauchements', () => {
    const words = 'Le système de gestion des ressources humaines est complexe et efficace'.split(' ')
    const chunks = chunkWords(words, 4)
    // Vérifier la couverture
    let total = 0
    for (const c of chunks) {
      total += c.length
    }
    expect(total).toBe(words.length)

    // Vérifier la contiguïté
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i].start).toBe(chunks[i - 1].start + chunks[i - 1].length)
    }
    expect(chunks[0].start).toBe(0)
  })

  it('le premier chunk commence toujours à 0', () => {
    const words = ['bonjour', 'le', 'monde']
    const chunks = chunkWords(words, 3)
    expect(chunks[0].start).toBe(0)
  })

  it('gère la ponctuation en fin de mot', () => {
    const words = ['Le', 'chat.', 'La', 'souris']
    const groups = toGroups(words, chunkWords(words, 3))
    // « Le chat. » devrait former un chunk (le point n'empêche pas le regroupement)
    expect(groups[0]).toEqual(['Le', 'chat.'])
    expect(groups[1]).toEqual(['La', 'souris'])
  })

  it('les ruptures de phrase créent des limites de chunk', () => {
    const words = ['mais', 'le', 'chat']
    const chunks = chunkWords(words, 3)
    // « mais » est un sentence breaker, il forme un chunk seul
    const groups = toGroups(words, chunks)
    expect(groups[0]).toEqual(['mais'])
  })

  it('fonctionne avec maxSize = 2 (blocs courts)', () => {
    const words = 'Le grand chat de la maison'.split(' ')
    const chunks = chunkWords(words, 2)
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(2)
    }
  })

  it('fonctionne avec maxSize = 5 (blocs larges)', () => {
    const words = 'dans la très grande ville de Paris'.split(' ')
    const chunks = chunkWords(words, 5)
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(5)
    }
  })
})
