import { describe, expect, it } from 'vitest'
import { describeSchedule, formatInterval, scheduleTimeline } from './doseSchedule'

describe('scheduleTimeline', () => {
  it('accumulates gaps from dose 1, in dose order', () => {
    expect(
      scheduleTimeline([
        { doseNumber: 3, daysAfterPrevious: 150 },
        { doseNumber: 1, daysAfterPrevious: null },
        { doseNumber: 2, daysAfterPrevious: 30 },
      ]),
    ).toEqual([
      { doseNumber: 1, gap: null, fromFirst: 0 },
      { doseNumber: 2, gap: 30, fromFirst: 30 },
      { doseNumber: 3, gap: 150, fromFirst: 180 },
    ])
  })
})

describe('formatInterval', () => {
  it('picks the most natural unit', () => {
    expect(formatInterval(21)).toBe('21 ngày')
    expect(formatInterval(28)).toBe('28 ngày')
    expect(formatInterval(30)).toBe('1 tháng')
    expect(formatInterval(150)).toBe('5 tháng')
    expect(formatInterval(3)).toBe('3 ngày')
  })
})

describe('describeSchedule', () => {
  it('describes every dose after the first, in order', () => {
    expect(
      describeSchedule([
        { doseNumber: 3, daysAfterPrevious: 150 },
        { doseNumber: 1, daysAfterPrevious: null },
        { doseNumber: 2, daysAfterPrevious: 30 },
      ]),
    ).toEqual(['Mũi 2 cách mũi 1: 1 tháng', 'Mũi 3 cách mũi 2: 5 tháng'])
  })

  it('returns nothing for a single dose', () => {
    expect(describeSchedule([{ doseNumber: 1, daysAfterPrevious: null }])).toEqual([])
  })
})
