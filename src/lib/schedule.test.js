import { describe, it, expect } from 'vitest'
import { suggestNextDay } from './schedule.js'

describe('suggestNextDay', () => {
  it('suggests day 1 when nothing done yet', () => {
    expect(suggestNextDay(null)).toBe(1)
    expect(suggestNextDay(0)).toBe(1)
  })
  it('advances to the next day', () => {
    expect(suggestNextDay(2)).toBe(3)
  })
  it('wraps from day 5 back to day 1', () => {
    expect(suggestNextDay(5)).toBe(1)
  })
})
