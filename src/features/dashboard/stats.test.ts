import { describe, expect, it } from 'vitest'
import { day, local, makeTask } from '@/test/factories'
import { completedPerDay, currentStreak, dailyProgress, openByPriority, overviewStats } from './stats'

const today = day(2026, 12, 3)
const done = (y: number, m: number, d: number) => makeTask({ completed_at: local(y, m, d, 12) })

describe('dailyProgress', () => {
  it('counts done today against what is still due or overdue', () => {
    const tasks = [
      done(2026, 12, 3),
      makeTask({ due_at: local(2026, 12, 3) }),
      makeTask({ due_at: local(2026, 12, 1) }), // overdue
      makeTask({ due_at: local(2026, 12, 10) }), // later: not counted
      done(2026, 12, 2), // yesterday: not counted
    ]
    const progress = dailyProgress(tasks, today)
    expect(progress.done).toBe(1)
    expect(progress.remaining).toBe(2)
    expect(progress.ratio).toBeCloseTo(1 / 3)
  })

  it('has a zero ratio when there is nothing to do', () => {
    expect(dailyProgress([], today)).toEqual({ done: 0, remaining: 0, ratio: 0 })
  })
})

describe('currentStreak', () => {
  it('counts consecutive days ending today', () => {
    expect(currentStreak([done(2026, 12, 3), done(2026, 12, 2), done(2026, 12, 1)], today)).toBe(3)
  })

  it('stays alive when nothing is done yet today but yesterday was', () => {
    expect(currentStreak([done(2026, 12, 2), done(2026, 12, 1)], today)).toBe(2)
  })

  it('stops at a gap', () => {
    expect(currentStreak([done(2026, 12, 3), done(2026, 12, 1)], today)).toBe(1)
  })

  it('is zero when yesterday was missed and nothing is done today', () => {
    expect(currentStreak([done(2026, 11, 30)], today)).toBe(0)
  })

  it('counts several tasks on one day as one day', () => {
    expect(currentStreak([done(2026, 12, 3), done(2026, 12, 3)], today)).toBe(1)
  })
})

describe('completedPerDay', () => {
  it('returns the last N days oldest first, ending today', () => {
    const result = completedPerDay([done(2026, 12, 3), done(2026, 12, 3), done(2026, 12, 1)], 7, today)
    expect(result).toHaveLength(7)
    expect(result[6]).toEqual({ date: today, count: 2 })
    expect(result[4].count).toBe(1) // Dec 1
    expect(result[0].date.getTime()).toBe(day(2026, 11, 27).getTime())
  })
})

describe('overviewStats', () => {
  it('summarises open, overdue, due this week and completed tasks', () => {
    const tasks = [
      makeTask({ due_at: local(2026, 12, 1) }), // overdue
      makeTask({ due_at: local(2026, 12, 5) }), // this week
      makeTask({ due_at: local(2026, 12, 20) }), // later
      makeTask(), // no date
      done(2026, 12, 3), // this week
      done(2026, 11, 23), // 10 days ago
    ]
    expect(overviewStats(tasks, today)).toEqual({
      open: 4,
      overdue: 1,
      dueThisWeek: 1,
      completedThisWeek: 1,
      completedTotal: 2,
    })
  })
})

describe('openByPriority', () => {
  it('counts only open tasks', () => {
    const tasks = [
      makeTask({ priority: 'high' }),
      makeTask({ priority: 'high' }),
      makeTask({ priority: 'low' }),
      makeTask({ priority: 'high', completed_at: local(2026, 12, 3) }),
    ]
    expect(openByPriority(tasks)).toEqual({ high: 2, medium: 0, low: 1, none: 0 })
  })
})
