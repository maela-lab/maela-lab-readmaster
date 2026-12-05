import { describe, it, expect } from 'vitest'
import { calculateSpeedTest, getLevel, getLevelLabel } from './speedTest'

describe('calculateSpeedTest', () => {
  it('calcule correctement MPM, compréhension et vitesse effective', () => {
    // 300 mots en 60 secondes = 300 MPM, 4/5 correct = 80 %
    const r = calculateSpeedTest(300, 60, 4, 5)
    expect(r.wpm).toBe(300)
    expect(r.comprehension).toBe(0.8)
    expect(r.effectiveWpm).toBe(240) // 300 × 0.8
    expect(r.correctAnswers).toBe(4)
  })

  it('renvoie 0 MPM si la durée est 0', () => {
    const r = calculateSpeedTest(300, 0, 5, 5)
    expect(r.wpm).toBe(0)
  })

  it('renvoie 0 compréhension si aucune question', () => {
    const r = calculateSpeedTest(300, 60, 0, 0)
    expect(r.comprehension).toBe(0)
  })

  it('arrondit les valeurs MPM et effectiveWpm', () => {
    // 250 mots en 45 secondes = 333.33 → 333
    const r = calculateSpeedTest(250, 45, 3, 5)
    expect(r.wpm).toBe(333)
    expect(r.effectiveWpm).toBe(200) // 333 × 0.6 = 199.8 → 200
  })

  it('vitesse effective = MPM × compréhension (formule)', () => {
    const r = calculateSpeedTest(400, 60, 5, 5)
    expect(r.effectiveWpm).toBe(Math.round(r.wpm * r.comprehension))
  })
})

describe('getLevel', () => {
  it('renvoie expert pour ≥ 400 MPM effectifs', () => {
    expect(getLevel(400)).toBe('expert')
    expect(getLevel(500)).toBe('expert')
  })

  it('renvoie avancé pour 300-399', () => {
    expect(getLevel(300)).toBe('avance')
    expect(getLevel(399)).toBe('avance')
  })

  it('renvoie intermédiaire pour 200-299', () => {
    expect(getLevel(200)).toBe('intermediaire')
    expect(getLevel(299)).toBe('intermediaire')
  })

  it('renvoie débutant pour < 200', () => {
    expect(getLevel(199)).toBe('debutant')
    expect(getLevel(0)).toBe('debutant')
  })
})

describe('getLevelLabel', () => {
  it('renvoie les labels français', () => {
    expect(getLevelLabel('debutant')).toBe('Débutant')
    expect(getLevelLabel('intermediaire')).toBe('Intermédiaire')
    expect(getLevelLabel('avance')).toBe('Avancé')
    expect(getLevelLabel('expert')).toBe('Expert')
  })
})
