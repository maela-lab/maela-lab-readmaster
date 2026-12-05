import { describe, it, expect } from 'vitest'
import {
  optimalRecognitionPoint,
  buildFlashes,
  buildFlashesFromChunks,
  findSentenceStarts,
} from './useRsvpPlayback'

/* ------------------------------------------------------------------ */
/* ORP (Optimal Recognition Point)                                     */
/* ------------------------------------------------------------------ */

describe('optimalRecognitionPoint', () => {
  it('renvoie 0 pour un mot de 1 lettre', () => {
    expect(optimalRecognitionPoint('a')).toBe(0)
  })

  it('renvoie 1 pour un mot de 2 à 5 lettres', () => {
    expect(optimalRecognitionPoint('le')).toBe(1)
    expect(optimalRecognitionPoint('mot')).toBe(1)
    expect(optimalRecognitionPoint('maison')).not.toBe(1) // 6 lettres → 2
    expect(optimalRecognitionPoint('cinq!')).toBe(1) // 5 chars
  })

  it('renvoie 2 pour un mot de 6 à 9 lettres', () => {
    expect(optimalRecognitionPoint('maison')).toBe(2)
    expect(optimalRecognitionPoint('excellent')).toBe(2) // 9 lettres
  })

  it('renvoie 3 pour un mot de 10 à 13 lettres', () => {
    expect(optimalRecognitionPoint('information')).toBe(3) // 11 lettres
    expect(optimalRecognitionPoint('exceptionnel')).toBe(3) // 12 lettres
  })

  it('renvoie 4 pour un mot de 14+ lettres', () => {
    expect(optimalRecognitionPoint('extraordinaire')).toBe(4) // 14 lettres
    expect(optimalRecognitionPoint('anticonstitutionnel')).toBe(4)
  })
})

/* ------------------------------------------------------------------ */
/* buildFlashes                                                        */
/* ------------------------------------------------------------------ */

describe('buildFlashes', () => {
  const words = ['Le', 'chat', 'mange', 'la', 'souris', 'grise.']

  it('crée un flash par mot quand wordsPerFlash=1', () => {
    const flashes = buildFlashes(words, 100, 1)
    expect(flashes).toHaveLength(6)
    expect(flashes[0]).toEqual({ words: ['Le'], globalStart: 100 })
    expect(flashes[5]).toEqual({ words: ['grise.'], globalStart: 105 })
  })

  it('crée des groupes de 2 mots', () => {
    const flashes = buildFlashes(words, 0, 2)
    expect(flashes).toHaveLength(3)
    expect(flashes[0]).toEqual({ words: ['Le', 'chat'], globalStart: 0 })
    expect(flashes[1]).toEqual({ words: ['mange', 'la'], globalStart: 2 })
    expect(flashes[2]).toEqual({ words: ['souris', 'grise.'], globalStart: 4 })
  })

  it('crée des groupes de 3 mots (dernier groupe incomplet)', () => {
    const flashes = buildFlashes(words, 10, 3)
    expect(flashes).toHaveLength(2)
    expect(flashes[0]).toEqual({ words: ['Le', 'chat', 'mange'], globalStart: 10 })
    expect(flashes[1]).toEqual({ words: ['la', 'souris', 'grise.'], globalStart: 13 })
  })

  it('renvoie un tableau vide pour un tableau vide', () => {
    expect(buildFlashes([], 0, 1)).toEqual([])
  })

  it('traite wordsPerFlash=0 comme wordsPerFlash=1', () => {
    const flashes = buildFlashes(words, 0, 0)
    expect(flashes).toHaveLength(6)
  })
})

/* ------------------------------------------------------------------ */
/* findSentenceStarts                                                  */
/* ------------------------------------------------------------------ */

describe('findSentenceStarts', () => {
  it("détecte les débuts de phrases après les points", () => {
    const words = ['Bonjour.', 'Comment', 'allez-vous', '?', 'Bien.']
    const starts = findSentenceStarts(words)
    // Phrase 1 commence à 0, phrase 2 à 1 (après "Bonjour."),
    // phrase 3 à 4 (après "?")
    expect(starts).toEqual([0, 1, 4])
  })

  it("détecte les points d'exclamation et de suspension", () => {
    const words = ['Super', '!', 'Et', 'maintenant...', 'Suite.']
    const starts = findSentenceStarts(words)
    expect(starts).toEqual([0, 2, 4])
  })

  it('renvoie [0] si aucune fin de phrase', () => {
    const words = ['un', 'deux', 'trois']
    expect(findSentenceStarts(words)).toEqual([0])
  })

  it("ne crée pas de début après le dernier mot", () => {
    const words = ['Fin.']
    // Le point est sur le dernier mot, pas de mot après → pas de nouveau début
    expect(findSentenceStarts(words)).toEqual([0])
  })
})

/* ------------------------------------------------------------------ */
/* buildFlashesFromChunks                                              */
/* ------------------------------------------------------------------ */

describe('buildFlashesFromChunks', () => {
  it('crée un flash par chunk', () => {
    const words = ['Le', 'chat', 'mange', 'la', 'souris']
    const chunks = [
      { start: 0, length: 2 },
      { start: 2, length: 1 },
      { start: 3, length: 2 },
    ]
    const flashes = buildFlashesFromChunks(words, 100, chunks)
    expect(flashes).toHaveLength(3)
    expect(flashes[0]).toEqual({ words: ['Le', 'chat'], globalStart: 100 })
    expect(flashes[1]).toEqual({ words: ['mange'], globalStart: 102 })
    expect(flashes[2]).toEqual({ words: ['la', 'souris'], globalStart: 103 })
  })

  it('retourne un tableau vide pour des mots vides', () => {
    expect(buildFlashesFromChunks([], 0, [])).toEqual([])
  })

  it('retourne un tableau vide pour des chunks vides', () => {
    expect(buildFlashesFromChunks(['mot'], 0, [])).toEqual([])
  })
})
