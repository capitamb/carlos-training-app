import { describe, it, expect } from 'vitest'
import program from '../data/program.json'

describe('program data', () => {
  it('has 5 training days each with exercises carrying ids and units', () => {
    expect(program.split).toHaveLength(5)
    for (const day of program.split) {
      expect(day.exercises.length).toBeGreaterThan(0)
      for (const ex of day.exercises) {
        expect(ex.id).toBeTruthy()
        expect(['kg', 'lb', 'bw']).toContain(ex.unit)
        expect(ex).toHaveProperty('videoUrl')
      }
    }
  })
})
