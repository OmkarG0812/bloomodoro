import { describe, expect, it } from 'vitest'
import { dueCards, nextSchedule, studyOrder } from './leitner.js'

// Wednesday 16 December 2026, 9 pm local time
const today = new Date(2026, 11, 16, 21, 0)

describe('nextSchedule', () => {
  it('moves a remembered card up a box and waits longer', () => {
    expect(nextSchedule(1, true, today)).toEqual({ box: 2, dueDate: '2026-12-17' })
    expect(nextSchedule(3, true, today)).toEqual({ box: 4, dueDate: '2026-12-23' })
  })

  it('keeps a card in the top box, two weeks away', () => {
    expect(nextSchedule(5, true, today)).toEqual({ box: 5, dueDate: '2026-12-30' })
  })

  it('sends a forgotten card back to box 1, due again today', () => {
    expect(nextSchedule(4, false, today)).toEqual({ box: 1, dueDate: '2026-12-16' })
  })

  it('crosses into the new year', () => {
    const lateDecember = new Date(2026, 11, 28, 23, 30)
    expect(nextSchedule(4, true, lateDecember).dueDate).toBe('2027-01-11')
  })
})

describe('due cards', () => {
  const cards = [
    { id: 'a', box: 3, due_date: '2026-12-16', created_at: '2026-12-01T10:00:00Z' },
    { id: 'b', box: 1, due_date: '2026-12-10', created_at: '2026-12-05T10:00:00Z' },
    { id: 'c', box: 2, due_date: '2026-12-17', created_at: '2026-12-02T10:00:00Z' },
    { id: 'd', box: 1, due_date: '2026-12-16', created_at: '2026-12-03T10:00:00Z' },
  ]

  it('finds cards due today or earlier', () => {
    expect(dueCards(cards, '2026-12-16').map((card) => card.id)).toEqual(['a', 'b', 'd'])
  })

  it('studies the hardest cards first, oldest first within a box', () => {
    expect(studyOrder(dueCards(cards, '2026-12-16')).map((card) => card.id)).toEqual([
      'd',
      'b',
      'a',
    ])
  })
})
