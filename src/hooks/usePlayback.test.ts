import { describe, it, expect } from 'vitest'
import { pacingMultiplier } from './usePlayback'

describe('pacingMultiplier', () => {
  it('retourne ×2.0 pour un point', () => {
    expect(pacingMultiplier('phrase.')).toBe(2.0)
  })

  it("retourne ×2.0 pour un point d'exclamation", () => {
    expect(pacingMultiplier('bravo!')).toBe(2.0)
  })

  it("retourne ×2.0 pour un point d'interrogation", () => {
    expect(pacingMultiplier('quoi?')).toBe(2.0)
  })

  it('retourne ×2.0 pour des points de suspension', () => {
    expect(pacingMultiplier('alors…')).toBe(2.0)
  })

  it('retourne ×1.4 pour une virgule', () => {
    expect(pacingMultiplier('oui,')).toBe(1.4)
  })

  it('retourne ×1.4 pour un point-virgule', () => {
    expect(pacingMultiplier('cependant;')).toBe(1.4)
  })

  it('retourne ×1.4 pour un deux-points', () => {
    expect(pacingMultiplier('suivant:')).toBe(1.4)
  })

  it('retourne ×1.4 pour un tiret long', () => {
    expect(pacingMultiplier('voici—')).toBe(1.4)
  })

  it('retourne ×1.2 pour un mot long (≥10 caractères)', () => {
    expect(pacingMultiplier('extraordinaire')).toBe(1.2)
    expect(pacingMultiplier('abcdefghij')).toBe(1.2)
  })

  it('retourne ×1.0 pour un mot court normal', () => {
    expect(pacingMultiplier('le')).toBe(1.0)
    expect(pacingMultiplier('texte')).toBe(1.0)
    expect(pacingMultiplier('lecture')).toBe(1.0)
  })

  it('la ponctuation prime sur la longueur', () => {
    // Mot long terminé par un point → la ponctuation gagne
    expect(pacingMultiplier('extraordinaire.')).toBe(2.0)
  })
})
