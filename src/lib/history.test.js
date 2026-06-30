import { describe, it, expect } from 'vitest'
import { mergeSessions, exerciseSeries } from './history.js'

const s = (date, day, entries = []) => ({ date, day, dayName: 'X', week: 1, block: 'Volume', entries, sessionNotes: '' })

describe('mergeSessions', () => {
  it('appends new sessions and sorts by date', () => {
    const out = mergeSessions([s('2026-04-10', 1)], [s('2026-04-08', 3)])
    expect(out.map((x) => x.date)).toEqual(['2026-04-08', '2026-04-10'])
  })
  it('dedupes on date+day, keeping existing', () => {
    const existing = [s('2026-04-08', 3, [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 8 }], notes: 'orig' }])]
    const incoming = [s('2026-04-08', 3, [{ exerciseId: 'd3-squat', sets: [], notes: 'dup' }])]
    const out = mergeSessions(existing, incoming)
    expect(out).toHaveLength(1)
    expect(out[0].entries[0].notes).toBe('orig')
  })
})

describe('exerciseSeries', () => {
  it('returns the heaviest set per session, unit preserved, sorted by date', () => {
    const sessions = [
      s('2026-04-08', 3, [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 8 }, { reps: 6, weight: 85, unit: 'kg', rpe: 9 }], notes: '' }]),
      s('2026-04-15', 3, [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 82, unit: 'kg', rpe: 8 }], notes: '' }]),
    ]
    const series = exerciseSeries(sessions, 'd3-squat')
    expect(series).toEqual([
      { date: '2026-04-08', topWeight: 85, topReps: 6, unit: 'kg' },
      { date: '2026-04-15', topWeight: 82, topReps: 8, unit: 'kg' },
    ])
  })
  it('ignores sessions without the exercise', () => {
    const sessions = [s('2026-04-08', 1, [{ exerciseId: 'd1-bench', sets: [{ reps: 8, weight: 70, unit: 'kg', rpe: 7 }], notes: '' }])]
    expect(exerciseSeries(sessions, 'd3-squat')).toEqual([])
  })
})
