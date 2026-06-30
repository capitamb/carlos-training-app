import { describe, it, expect } from 'vitest'
import { getBlockForWeek } from './blocks.js'

describe('getBlockForWeek', () => {
  it('weeks 1-4 are Volume', () => {
    expect(getBlockForWeek(1)).toEqual({ name: 'Volume', rpe: '7-8', repRange: '8-12' })
    expect(getBlockForWeek(4).name).toBe('Volume')
  })
  it('weeks 5-8 are Intensity', () => {
    expect(getBlockForWeek(5).name).toBe('Intensity')
    expect(getBlockForWeek(8)).toEqual({ name: 'Intensity', rpe: '8-9', repRange: '6-10' })
  })
  it('weeks 9-11 are Heavy', () => {
    expect(getBlockForWeek(9).name).toBe('Heavy')
    expect(getBlockForWeek(11)).toEqual({ name: 'Heavy', rpe: '9', repRange: '4-6' })
  })
  it('week 12 is Deload', () => {
    expect(getBlockForWeek(12)).toEqual({ name: 'Deload', rpe: '5-6', repRange: '8-10' })
  })
  it('throws outside 1-12', () => {
    expect(() => getBlockForWeek(0)).toThrow(RangeError)
    expect(() => getBlockForWeek(13)).toThrow(RangeError)
  })
})
