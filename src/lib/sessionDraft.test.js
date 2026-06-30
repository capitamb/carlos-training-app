import { describe, it, expect } from 'vitest'
import { buildDraft } from './sessionDraft.js'

describe('buildDraft', () => {
  it('builds entries for every exercise in the day, prefilling weight and copying unit', () => {
    const draft = buildDraft({ dayNumber: 1, week: 1 })
    expect(draft.dayName).toBe('Chest + Triceps')
    expect(draft.block.name).toBe('Volume')
    const bench = draft.entries.find((e) => e.exerciseId === 'd1-bench')
    expect(bench.sets).toHaveLength(4) // d1-bench has sets:4
    expect(bench.sets[0].weight).toBe(70) // prefilled
    expect(bench.sets[0].unit).toBe('kg') // copied verbatim
    expect(bench.sets[0].reps).toBeNull()
    expect(bench.sets[0].rpe).toBeNull()
  })
  it('keeps weight null for to-be-calibrated exercises and never converts units', () => {
    const draft = buildDraft({ dayNumber: 1, week: 1 })
    const cableFly = draft.entries.find((e) => e.exerciseId === 'd1-cablefly')
    expect(cableFly.sets[0].weight).toBeNull() // weight: null in program
    expect(cableFly.sets[0].unit).toBe('lb') // lb stays lb — no conversion
  })
  it('reflects the block target for the chosen week', () => {
    const draft = buildDraft({ dayNumber: 3, week: 10 })
    expect(draft.block.name).toBe('Heavy')
    expect(draft.entries[0].target.rpe).toBe('9')
    expect(draft.entries[0].target.repRange).toBe('4-6')
  })
})
