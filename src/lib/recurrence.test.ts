import { describe, expect, it } from 'vitest'
import { day, local, makeTask } from '@/test/factories'
import { nextOccurrence, recurrenceLabel } from './recurrence'

const today = day(2026, 12, 3) // a Thursday

describe('nextOccurrence', () => {
  it('moves a daily task to tomorrow', () => {
    const task = makeTask({ due_at: local(2026, 12, 3), recurrence_rule: 'FREQ=DAILY' })
    expect(new Date(nextOccurrence(task, today)!.due_at).getTime()).toBe(day(2026, 12, 4).getTime())
  })

  it('moves a weekly task by seven days', () => {
    const task = makeTask({ due_at: local(2026, 12, 3), recurrence_rule: 'FREQ=WEEKLY' })
    expect(new Date(nextOccurrence(task, today)!.due_at).getTime()).toBe(day(2026, 12, 10).getTime())
  })

  it('skips the weekend for a weekday rule', () => {
    const friday = day(2026, 12, 4)
    const task = makeTask({ due_at: local(2026, 12, 4), recurrence_rule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' })
    expect(new Date(nextOccurrence(task, friday)!.due_at).getTime()).toBe(day(2026, 12, 7).getTime())
  })

  it('keeps the 31st instead of getting stuck on the 28th', () => {
    const task = makeTask({ due_at: local(2027, 1, 31), recurrence_rule: 'FREQ=MONTHLY' })
    expect(new Date(nextOccurrence(task, day(2027, 1, 31))!.due_at).getTime()).toBe(day(2027, 2, 28).getTime())
  })

  it('jumps past today when the task was overdue', () => {
    const task = makeTask({ due_at: local(2026, 12, 1), recurrence_rule: 'FREQ=DAILY' })
    expect(new Date(nextOccurrence(task, today)!.due_at).getTime()).toBe(day(2026, 12, 4).getTime())
  })

  it('keeps the time of day', () => {
    const task = makeTask({ due_at: local(2026, 12, 3, 9, 30), due_has_time: true, recurrence_rule: 'FREQ=DAILY' })
    const next = nextOccurrence(task, today)!
    const date = new Date(next.due_at)
    expect(next.due_has_time).toBe(true)
    expect([date.getHours(), date.getMinutes()]).toEqual([9, 30])
  })

  it('returns null when there is nothing to repeat', () => {
    expect(nextOccurrence(makeTask({ due_at: local(2026, 12, 3) }), today)).toBeNull()
    expect(nextOccurrence(makeTask({ recurrence_rule: 'FREQ=DAILY' }), today)).toBeNull()
  })

  it('returns null for a rule it does not know', () => {
    const task = makeTask({ due_at: local(2026, 12, 3), recurrence_rule: 'FREQ=HOURLY' })
    expect(nextOccurrence(task, today)).toBeNull()
  })
})

describe('recurrenceLabel', () => {
  it('names known rules and ignores empty or unknown ones', () => {
    expect(recurrenceLabel('FREQ=DAILY')).toBe('Every day')
    expect(recurrenceLabel('')).toBeNull()
    expect(recurrenceLabel(null)).toBeNull()
    expect(recurrenceLabel('FREQ=HOURLY')).toBeNull()
  })
})
