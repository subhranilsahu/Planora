import { describe, expect, it } from 'vitest'
import { day, local, makeTask } from '@/test/factories'
import { planDay, slotOf, tasksToSchedule } from './slots'

const FRI = day(2026, 12, 4)
const SAT = day(2026, 12, 5)

describe('slotOf', () => {
  it('rounds a time down to its half hour', () => {
    expect(slotOf(9 * 60)).toBe(540)
    expect(slotOf(9 * 60 + 29)).toBe(540)
    expect(slotOf(9 * 60 + 30)).toBe(570)
  })
})

describe('planDay', () => {
  it('groups timed tasks of that day by half hour and sorts inside a slot', () => {
    const late = makeTask({ due_at: local(2026, 12, 4, 9, 20), due_has_time: true })
    const early = makeTask({ due_at: local(2026, 12, 4, 9, 5), due_has_time: true })
    const next = makeTask({ due_at: local(2026, 12, 4, 9, 30), due_has_time: true })
    const { bySlot, planned } = planDay([late, early, next], FRI)
    expect(planned).toBe(3)
    expect(bySlot.get(540)).toEqual([early, late])
    expect(bySlot.get(570)).toEqual([next])
  })

  it('ignores other days, untimed, and completed tasks', () => {
    const tasks = [
      makeTask({ due_at: local(2026, 12, 5, 9), due_has_time: true }),
      makeTask({ due_at: local(2026, 12, 4), due_has_time: false }),
      makeTask({ due_at: local(2026, 12, 4, 9), due_has_time: true, completed_at: local(2026, 12, 4, 10) }),
    ]
    expect(planDay(tasks, FRI).planned).toBe(0)
  })

  it('widens the hour range for tasks outside 6 to 22', () => {
    const early = makeTask({ due_at: local(2026, 12, 4, 4, 15), due_has_time: true })
    const late = makeTask({ due_at: local(2026, 12, 4, 23, 30), due_has_time: true })
    const { first, last } = planDay([early, late], FRI)
    expect(first).toBe(4)
    expect(last).toBe(23)
  })

  it('keeps the default range when there are no tasks', () => {
    const { first, last } = planDay([], FRI)
    expect([first, last]).toEqual([6, 22])
  })
})

describe('tasksToSchedule', () => {
  const today = FRI
  const noDate = makeTask()
  const untimedToday = makeTask({ due_at: local(2026, 12, 4), due_has_time: false })
  const untimedTomorrow = makeTask({ due_at: local(2026, 12, 5), due_has_time: false })
  const overdue = makeTask({ due_at: local(2026, 12, 2), due_has_time: false })
  const timed = makeTask({ due_at: local(2026, 12, 4, 9), due_has_time: true })
  const done = makeTask({ completed_at: local(2026, 12, 3, 9) })
  const all = [noDate, untimedToday, untimedTomorrow, overdue, timed, done]

  it('for today: no-date, untimed today, and overdue tasks', () => {
    expect(tasksToSchedule(all, FRI, today)).toEqual([noDate, untimedToday, overdue])
  })

  it('for another day: no-date and that day, but not overdue', () => {
    expect(tasksToSchedule(all, SAT, today)).toEqual([noDate, untimedTomorrow])
  })
})
