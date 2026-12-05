import { describe, it, expect } from 'vitest'
import { recommendMode, type RecommendationInput } from './modeRecommendation'

function input(overrides: Partial<RecommendationInput> = {}): RecommendationInput {
  return {
    preference: 'auto',
    goal: 'general',
    effectiveWpm: 250,
    avgComprehension: 0.75,
    ...overrides,
  }
}

describe('recommendMode', () => {
  it('respects explicit preference "read"', () => {
    const r = recommendMode(input({ preference: 'read' }))
    expect(r.mode).toBe('scroll')
  })

  it('respects explicit preference "listen"', () => {
    const r = recommendMode(input({ preference: 'listen' }))
    expect(r.mode).toBe('listen')
  })

  it('respects explicit preference "listen-read"', () => {
    const r = recommendMode(input({ preference: 'listen-read' }))
    expect(r.mode).toBe('listen-read')
  })

  it('recommends listen-read for difficult text + low comprehension', () => {
    const r = recommendMode(input({ readability: 'hard', avgComprehension: 0.4 }))
    expect(r.mode).toBe('listen-read')
  })

  it('recommends pacer for difficult text + ok comprehension', () => {
    const r = recommendMode(input({ readability: 'very-hard', avgComprehension: 0.8 }))
    expect(r.mode).toBe('pacer')
  })

  it('recommends rsvp for speed goal + fast reader', () => {
    const r = recommendMode(input({ goal: 'speed', effectiveWpm: 350 }))
    expect(r.mode).toBe('rsvp')
  })

  it('recommends pacer for speed goal + intermediate reader', () => {
    const r = recommendMode(input({ goal: 'speed', effectiveWpm: 220 }))
    expect(r.mode).toBe('pacer')
  })

  it('recommends listen-read for comprehension goal', () => {
    const r = recommendMode(input({ goal: 'comprehension' }))
    expect(r.mode).toBe('listen-read')
  })

  it('recommends listen-read for memorize goal', () => {
    const r = recommendMode(input({ goal: 'memorize' }))
    expect(r.mode).toBe('listen-read')
  })

  it('recommends listen for fatigue goal', () => {
    const r = recommendMode(input({ goal: 'fatigue' }))
    expect(r.mode).toBe('listen')
  })

  it('recommends chunk for low comprehension (no difficult text)', () => {
    const r = recommendMode(input({ avgComprehension: 0.45, readability: 'standard' }))
    expect(r.mode).toBe('chunk')
  })

  it('recommends scroll for beginner', () => {
    const r = recommendMode(input({ effectiveWpm: 120, avgComprehension: -1 }))
    expect(r.mode).toBe('scroll')
  })

  it('defaults to pacer for average reader', () => {
    const r = recommendMode(input({ effectiveWpm: 280, avgComprehension: 0.8 }))
    expect(r.mode).toBe('pacer')
  })

  it('always provides a reason string', () => {
    for (const pref of ['auto', 'read', 'listen', 'listen-read', 'read-aloud'] as const) {
      const r = recommendMode(input({ preference: pref }))
      expect(r.reason).toBeTruthy()
      expect(typeof r.reason).toBe('string')
    }
  })
})
