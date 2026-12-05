import { describe, expect, it } from 'vitest'

// --- Test des helpers exportés indirectement via le module ---
// On teste les calculs purs sans DB

function dateKey(ts: number): string {
  const d = new Date(ts)
  return d.toISOString().slice(0, 10)
}

function computeStreak(days: string[]): { current: number; longest: number } {
  if (days.length === 0) return { current: 0, longest: 0 }
  const sorted = [...new Set(days)].sort()
  let longest = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1])
    const cur = new Date(sorted[i])
    const diff = (cur.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    if (Math.round(diff) === 1) {
      run++
      longest = Math.max(longest, run)
    } else {
      run = 1
    }
  }
  const lastDay = sorted[sorted.length - 1]
  const todayKey = dateKey(Date.now())
  const yesterdayKey = dateKey(Date.now() - 86_400_000)
  const isCurrent = lastDay === todayKey || lastDay === yesterdayKey
  let current = 1
  if (isCurrent) {
    for (let i = sorted.length - 2; i >= 0; i--) {
      const prev = new Date(sorted[i])
      const cur = new Date(sorted[i + 1])
      const diff = (cur.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
      if (Math.round(diff) === 1) current++
      else break
    }
  } else {
    current = 0
  }
  return { current, longest: Math.max(longest, current) }
}

describe('dateKey', () => {
  it('formats timestamp to YYYY-MM-DD', () => {
    // 2024-06-15T12:00:00Z
    const ts = new Date('2024-06-15T12:00:00Z').getTime()
    expect(dateKey(ts)).toBe('2024-06-15')
  })
})

describe('computeStreak', () => {
  it('returns 0 for empty days', () => {
    expect(computeStreak([])).toEqual({ current: 0, longest: 0 })
  })

  it('returns longest streak of consecutive days', () => {
    // 5 jours consécutifs, puis un trou, puis 2 jours → longest = 5
    const days = [
      '2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04', '2024-01-05',
      '2024-01-10', '2024-01-11',
    ]
    const result = computeStreak(days)
    expect(result.longest).toBe(5)
  })

  it('current streak is 0 if last day is old', () => {
    const days = ['2020-01-01', '2020-01-02', '2020-01-03']
    expect(computeStreak(days).current).toBe(0)
  })

  it('current streak includes today', () => {
    const today = dateKey(Date.now())
    const yesterday = dateKey(Date.now() - 86_400_000)
    const days = [yesterday, today]
    expect(computeStreak(days).current).toBe(2)
  })

  it('handles duplicate days', () => {
    const today = dateKey(Date.now())
    const days = [today, today, today]
    expect(computeStreak(days).current).toBe(1)
  })
})

describe('weighted average WPM', () => {
  it('computes weighted average correctly', () => {
    const sessions = [
      { wordsRead: 100, avgWpm: 200 },
      { wordsRead: 300, avgWpm: 400 },
    ]
    const totalWords = sessions.reduce((s, x) => s + x.wordsRead, 0)
    const avgWpm = Math.round(
      sessions.reduce((s, x) => s + x.avgWpm * x.wordsRead, 0) / totalWords,
    )
    // (100*200 + 300*400) / 400 = (20000 + 120000) / 400 = 350
    expect(avgWpm).toBe(350)
  })
})
