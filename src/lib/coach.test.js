import { describe, it, expect } from 'vitest'
import { buildCoachContext, getApiKey, setApiKey } from './coach.js'

const sessions = [
  {
    date: '2026-06-27', day: 1, dayName: 'Chest + Triceps', week: 12, block: 'Deload',
    entries: [{ exerciseId: 'd1-bench', sets: [{ reps: 10, weight: 70, unit: 'kg', rpe: 8 }], notes: '' }],
    sessionNotes: 'dormí mal',
  },
]

describe('buildCoachContext', () => {
  it('includes week, block, program exercises, history and notes', () => {
    const ctx = buildCoachContext({ sessions, week: 12 })
    expect(ctx).toContain('SEMANA ACTUAL: 12')
    expect(ctx).toContain('Deload')
    expect(ctx).toContain('Barbell Bench Press')
    expect(ctx).toContain('2026-06-27')
    expect(ctx).toContain('dormí mal')
    expect(ctx).toContain('10x70kg@RPE8') // unidades literales en el contexto
  })
  it('handles empty history', () => {
    const ctx = buildCoachContext({ sessions: [], week: 1 })
    expect(ctx).toContain('sin sesiones registradas')
  })
})

describe('api key storage', () => {
  it('stores and clears the key locally', () => {
    setApiKey('sk-ant-test123')
    expect(getApiKey()).toBe('sk-ant-test123')
    setApiKey('')
    expect(getApiKey()).toBe('')
  })
})
