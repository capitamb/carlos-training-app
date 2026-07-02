import { describe, it, expect } from 'vitest'
import { suggestProgressions } from './progression.js'

// d1-bench: 4x8-10 @ RPE 7-8, 70 kg, upperCompound
// d3-squat: 4x8-8 @ RPE 7-8, 80 kg, lowerCompound
// d1-pecdec: 3x12-15 @ RPE 7, 95 lb, accessory
// d2-pullup: 4x8-10 @ RPE 8, bw
const sess = (date, entries) => ({ date, day: 1, dayName: 'X', week: 1, block: 'Volume', entries, sessionNotes: '' })
const entry = (id, sets) => ({ exerciseId: id, sets, notes: '' })
const set = (reps, weight, unit, rpe) => ({ reps, weight, unit, rpe })

describe('suggestProgressions', () => {
  it('suggests +2.5 kg for upper compound after 2 qualifying sessions', () => {
    const sessions = [
      sess('2026-06-20', [entry('d1-bench', [set(10, 70, 'kg', 8), set(10, 70, 'kg', 8), set(10, 70, 'kg', 7), set(10, 70, 'kg', 8)])]),
      sess('2026-06-27', [entry('d1-bench', [set(10, 70, 'kg', 7), set(10, 70, 'kg', 8), set(10, 70, 'kg', 8), set(10, 70, 'kg', 8)])]),
    ]
    const out = suggestProgressions(sessions)
    const bench = out.find((s) => s.exerciseId === 'd1-bench')
    expect(bench.newWeight).toBe(72.5)
  })

  it('suggests +5 kg for lower compound', () => {
    const sessions = [
      sess('2026-06-20', [entry('d3-squat', [set(8, 80, 'kg', 8)])]),
      sess('2026-06-27', [entry('d3-squat', [set(8, 80, 'kg', 7)])]),
    ]
    const squat = suggestProgressions(sessions).find((s) => s.exerciseId === 'd3-squat')
    expect(squat.newWeight).toBe(85)
  })

  it('does not suggest with only 1 qualifying session', () => {
    const sessions = [
      sess('2026-06-27', [entry('d1-bench', [set(10, 70, 'kg', 8)])]),
    ]
    expect(suggestProgressions(sessions)).toEqual([])
  })

  it('does not suggest if a session misses top reps or exceeds target RPE', () => {
    const sessions = [
      sess('2026-06-20', [entry('d1-bench', [set(9, 70, 'kg', 8)])]),   // reps below top
      sess('2026-06-27', [entry('d1-bench', [set(10, 70, 'kg', 9)])]),  // RPE above target
    ]
    expect(suggestProgressions(sessions)).toEqual([])
  })

  it('accessories get a textual step suggestion, never a kg increment', () => {
    const sessions = [
      sess('2026-06-20', [entry('d1-pecdec', [set(15, 95, 'lb', 7)])]),
      sess('2026-06-27', [entry('d1-pecdec', [set(15, 95, 'lb', 7)])]),
    ]
    const pec = suggestProgressions(sessions).find((s) => s.exerciseId === 'd1-pecdec')
    expect(pec.newWeight).toBeUndefined()
    expect(pec.message).toMatch(/escalón/)
  })

  it('bodyweight suggests adding load', () => {
    const sessions = [
      sess('2026-06-20', [entry('d2-pullup', [set(10, 0, 'bw', 8)])]),
      sess('2026-06-27', [entry('d2-pullup', [set(10, 0, 'bw', 7)])]),
    ]
    const pu = suggestProgressions(sessions).find((s) => s.exerciseId === 'd2-pullup')
    expect(pu.message).toMatch(/lastre/)
  })
})
