import { describe, it, expect } from 'vitest'
import { getDays, getDay, getExercise, validateProgram, getProgram } from './program.js'

describe('program lookups', () => {
  it('returns 5 days', () => {
    expect(getDays()).toHaveLength(5)
  })
  it('finds a day by number', () => {
    expect(getDay(3).name).toBe('Legs')
  })
  it('finds an exercise by id', () => {
    expect(getExercise('d1-bench').name).toBe('Barbell Bench Press')
  })
  it('returns undefined for unknown ids', () => {
    expect(getExercise('nope')).toBeUndefined()
  })
  it('validateProgram returns no errors for the shipped program', () => {
    expect(validateProgram(getProgram())).toEqual([])
  })
  it('validateProgram flags a missing exercise id', () => {
    const bad = { split: [{ day: 1, name: 'X', exercises: [{ name: 'no id', unit: 'kg' }] }] }
    expect(validateProgram(bad).length).toBeGreaterThan(0)
  })
})
