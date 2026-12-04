import { describe, expect, it } from 'vitest'
import { day, local, makeTask } from '@/test/factories'
import { dayHeading, formatDue, fromInputs, isOverdue, relativeDay, rescheduleTo } from './dates'

const today = day(2026, 12, 3)

describe('relativeDay', () => {
  it('uses words for yesterday, today and tomorrow', () => {
    expect(relativeDay(day(2026, 12, 2), today)).toBe('Yesterday')
    expect(relativeDay(day(2026, 12, 3), today)).toBe('Today')
    expect(relativeDay(day(2026, 12, 4), today)).toBe('Tomorrow')
  })

  it('shows the weekday for this year and the year for other years', () => {
    expect(relativeDay(day(2026, 12, 10), today)).toBe('Thu 10 Dec')
    expect(relativeDay(day(2027, 1, 5), today)).toBe('5 Jan 2027')
  })
})

describe('isOverdue', () => {
  it('is overdue only when the due day is before today', () => {
    expect(isOverdue({ due_at: local(2026, 12, 2) }, today)).toBe(true)
    expect(isOverdue({ due_at: local(2026, 12, 3) }, today)).toBe(false)
    expect(isOverdue({ due_at: null }, today)).toBe(false)
  })

  it('does not count a task due later today as overdue, even if the time has passed', () => {
    expect(isOverdue({ due_at: local(2026, 12, 3, 0, 5) }, today)).toBe(false)
  })
})

describe('rescheduleTo', () => {
  it('keeps the clock time when the task has one', () => {
    const task = makeTask({ due_at: local(2026, 12, 3, 17, 45), due_has_time: true })
    const moved = rescheduleTo(task, day(2026, 12, 9))
    const date = new Date(moved.due_at)
    expect(moved.due_has_time).toBe(true)
    expect([date.getDate(), date.getHours(), date.getMinutes()]).toEqual([9, 17, 45])
  })

  it('moves a date-only task to local midnight of the new day', () => {
    const moved = rescheduleTo(makeTask({ due_at: local(2026, 12, 3) }), day(2026, 12, 9))
    expect(new Date(moved.due_at).getTime()).toBe(day(2026, 12, 9).getTime())
    expect(moved.due_has_time).toBe(false)
  })
})

describe('fromInputs', () => {
  it('returns no due date for an empty date', () => {
    expect(fromInputs('', '09:00')).toEqual({ due_at: null, due_has_time: false })
  })

  it('returns no due date for nonsense', () => {
    expect(fromInputs('not-a-date', '')).toEqual({ due_at: null, due_has_time: false })
  })

  it('makes a date-only due date at local midnight', () => {
    const result = fromInputs('2026-12-05', '')
    expect(result.due_has_time).toBe(false)
    expect(new Date(result.due_at!).getTime()).toBe(day(2026, 12, 5).getTime())
  })

  it('adds the time when given', () => {
    const result = fromInputs('2026-12-05', '17:30')
    const date = new Date(result.due_at!)
    expect(result.due_has_time).toBe(true)
    expect([date.getDate(), date.getHours(), date.getMinutes()]).toEqual([5, 17, 30])
  })
})

describe('formatDue and dayHeading', () => {
  it('returns null without a due date', () => {
    expect(formatDue({ due_at: null, due_has_time: false })).toBeNull()
  })

  it('adds the time after a dot when the task has one', () => {
    expect(formatDue({ due_at: local(2026, 12, 20, 9, 0), due_has_time: true })).toContain(' · ')
  })

  it('labels tomorrow specially in headings', () => {
    expect(dayHeading(day(2026, 12, 4), today)).toBe('Tomorrow · Fri 4 Dec')
    expect(dayHeading(day(2026, 12, 10), today)).toBe('Thursday, 10 December')
  })
})
