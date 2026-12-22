import { describe, expect, it } from 'vitest'
import { dayAfter, dayName, planSections, sortTasks } from './plan.js'

const task = (id, due_date, done = false, created_at = `2026-12-01T00:00:0${id}Z`) => ({
  id,
  title: `Task ${id}`,
  due_date,
  done,
  created_at,
})

describe('the Tasks page plan', () => {
  it('puts every task in the right section', () => {
    const today = '2026-12-31'
    const tasks = sortTasks([
      task(1, '2026-12-29'), // missed
      task(2, '2026-12-30', true), // done yesterday
      task(3, '2026-12-31'),
      task(4, '2026-12-31', true),
      task(5, '2027-01-01'), // tomorrow, across the new year
      task(6, '2027-01-05'),
      task(7, '2027-01-03'),
      task(8, '2027-01-03'),
      task(9, '2026-12-27', true),
    ])
    const plan = planSections(tasks, today)
    expect(plan.missed.map((t) => t.id)).toEqual([1])
    expect(plan.today.map((t) => t.id)).toEqual([3, 4])
    expect(plan.tomorrow.map((t) => t.id)).toEqual([5])
    expect(plan.later).toEqual([
      { date: '2027-01-03', tasks: [tasks[6], tasks[7]] },
      { date: '2027-01-05', tasks: [tasks[8]] },
    ])
    expect(plan.doneEarlier.map((t) => t.id)).toEqual([2, 9]) // newest first
  })

  it('names days in words', () => {
    expect(dayName('2026-12-31', '2026-12-31')).toBe('Today')
    expect(dayName('2027-01-01', '2026-12-31')).toBe('Tomorrow')
    expect(dayName('2026-12-30', '2026-12-31')).toBe('Yesterday')
    expect(dayName('2027-01-07', '2026-12-31')).toMatch(/Thu.*7.*Jan/)
    expect(dayAfter('2028-02-28')).toBe('2028-02-29') // a leap year
  })

  it('keeps a moved task in date order', () => {
    const moved = sortTasks([task(1, '2027-01-02'), task(2, '2027-01-01'), task(3, '2027-01-01')])
    expect(moved.map((t) => t.id)).toEqual([2, 3, 1])
  })
})
