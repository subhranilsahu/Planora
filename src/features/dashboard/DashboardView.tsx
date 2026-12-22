import { format } from 'date-fns'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { CountUp, priorityMeta } from '@/components/ui'
import { cn } from '@/lib/cn'
import { startOfToday } from '@/lib/dates'
import { QuickAdd } from '@/features/tasks/QuickAdd'
import { TaskList } from '@/features/tasks/TaskList'
import { todayTasks } from '@/features/tasks/selectors'
import { useTasks } from '@/features/tasks/TasksProvider'
import type { TaskPriority } from '@/types/database'
import { completedPerDay, currentStreak, dailyProgress, openByPriority, overviewStats } from './stats'

const ease = [0.22, 1, 0.36, 1] as const

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** Cards rise in one after another. */
function Reveal({ index, className, children }: { index: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease, delay: 0.1 + index * 0.06 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function StatCard({ label, value, tone, to }: { label: string; value: number; tone?: 'danger'; to: string }) {
  return (
    <Link
      to={to}
      className="card-gradient block h-full rounded-card border border-line p-5 shadow-card sm:p-6"
    >
      <CountUp
        value={value}
        className={cn('font-display text-4xl sm:text-5xl', tone === 'danger' && value > 0 ? 'text-danger' : 'text-gradient')}
      />
      <p className="mt-1 text-base text-ink-muted">{label}</p>
    </Link>
  )
}

function Panel({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn('card-gradient h-full rounded-card border border-line p-5 shadow-card sm:p-7', className)}>
      <h2 className="mb-5 text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

function ProgressRing({ ratio, size = 148 }: { ratio: number; size?: number }) {
  const stroke = 14
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-sunken" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: circumference * (1 - ratio) }}
        transition={{ duration: 1.2, ease, delay: 0.3 }}
        className="stroke-accent"
      />
    </svg>
  )
}

export function DashboardView() {
  const { tasks } = useTasks()
  const today = startOfToday()
  const progress = dailyProgress(tasks, today)
  const week = completedPerDay(tasks, 7, today)
  const streak = currentStreak(tasks, today)
  const stats = overviewStats(tasks, today)
  const priorities = openByPriority(tasks)
  const { overdue, dueToday } = todayTasks(tasks, today)
  const focus = [...overdue, ...dueToday].slice(0, 6)
  const weekMax = Math.max(1, ...week.map((day) => day.count))
  const percent = Math.round(progress.ratio * 100)
  const totalToday = progress.done + progress.remaining
  const priorityOrder: TaskPriority[] = ['high', 'medium', 'low', 'none']

  return (
    <>
      <PageHeader title={greeting(new Date().getHours())} subtitle={format(today, 'EEEE, d MMMM')} />

      <QuickAdd defaultDue={today} placeholder="What's on your mind today?" />

      <div data-static className="grid gap-4 lg:gap-5 xl:grid-cols-12">
        <Reveal index={0} className="xl:col-span-5">
          <section className="card-gradient h-full overflow-hidden rounded-card border border-line p-5 shadow-card sm:p-7">
            <h2 className="relative text-lg font-semibold tracking-tight">Today's progress</h2>
            <div className="relative mt-5 flex flex-wrap items-center gap-5">
              <div className="relative shrink-0">
                <ProgressRing ratio={progress.ratio} />
                <span className="absolute inset-0 grid place-items-center font-display text-5xl">
                  <span>
                    <CountUp value={percent} />
                    <span className="text-3xl">%</span>
                  </span>
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-3xl leading-tight sm:text-4xl">
                  {totalToday === 0
                    ? 'Nothing planned today'
                    : progress.remaining === 0
                      ? 'All done for today'
                      : `${progress.remaining} left to do`}
                </p>
                <p className="mt-2 text-base text-ink-muted">{progress.done} completed today</p>
                {streak > 0 && (
                  <p className="mt-3 inline-flex whitespace-nowrap rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent">
                    {streak}-day streak
                  </p>
                )}
              </div>
            </div>
          </section>
        </Reveal>

        <Reveal index={1} className="xl:col-span-7">
          <Panel title="Last 7 days">
            <div
              role="img"
              aria-label={`Tasks completed per day: ${week.map((day) => `${format(day.date, 'EEEE')} ${day.count}`).join(', ')}`}
              className="flex h-52 items-end gap-2 sm:gap-4"
            >
              {week.map((day, index) => {
                const isToday = index === week.length - 1
                const height = day.count === 0 ? 6 : Math.max(18, (day.count / weekMax) * 140)
                return (
                  <div key={day.date.getTime()} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-sm font-semibold tabular-nums text-ink-muted">
                      {day.count > 0 ? day.count : ''}
                    </span>
                    <motion.div
                      initial={{ height: 6 }}
                      animate={{ height }}
                      transition={{ duration: 0.7, ease, delay: 0.3 + index * 0.06 }}
                      className={cn('w-full max-w-12 rounded-t-md', isToday ? 'bg-brand' : 'bg-accent/30')}
                    />
                    <span className={cn('text-sm', isToday ? 'font-semibold text-ink' : 'text-ink-faint')}>
                      {format(day.date, 'EEE')}
                    </span>
                  </div>
                )
              })}
            </div>
          </Panel>
        </Reveal>
      </div>

      <div data-static className="mt-4 grid grid-cols-2 gap-4 lg:mt-5 lg:grid-cols-4 lg:gap-5">
        {[
          { label: 'Open tasks', value: stats.open, to: '/search' },
          { label: 'Overdue', value: stats.overdue, to: '/today', tone: 'danger' as const },
          { label: 'Due in 7 days', value: stats.dueThisWeek, to: '/upcoming' },
          { label: 'Done this week', value: stats.completedThisWeek, to: '/completed' },
        ].map((card, index) => (
          <Reveal key={card.label} index={2 + index}>
            <StatCard {...card} />
          </Reveal>
        ))}
      </div>

      <div data-static className="mt-4 grid gap-4 lg:mt-5 lg:gap-5 xl:grid-cols-12">
        <Reveal index={6} className="xl:col-span-5">
          <Panel title="Open by priority">
            <ul className="flex flex-col gap-4">
              {priorityOrder.map((priority, index) => {
                const count = priorities[priority]
                return (
                  <li key={priority} className="flex items-center gap-4 text-base">
                    <span className="w-28 shrink-0 font-medium text-ink-muted">{priorityMeta[priority].label}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-sunken">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${stats.open === 0 ? 0 : (count / stats.open) * 100}%` }}
                        transition={{ duration: 0.8, ease, delay: 0.5 + index * 0.08 }}
                        className={cn('h-full rounded-full', priorityMeta[priority].dot)}
                      />
                    </div>
                    <span className="w-8 text-right font-semibold tabular-nums">{count}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-6 text-base text-ink-muted">
              <CountUp value={stats.completedTotal} className="font-display text-3xl text-ink" />{' '}
              {stats.completedTotal === 1 ? 'task' : 'tasks'} completed all time
            </p>
          </Panel>
        </Reveal>

        <Reveal index={7} className="xl:col-span-7">
          <Panel title="Focus now">
            {focus.length === 0 ? (
              <p className="text-base text-ink-muted">Nothing due. Enjoy the calm, or plan something above.</p>
            ) : (
              <TaskList tasks={focus} meta="time" />
            )}
          </Panel>
        </Reveal>
      </div>
    </>
  )
}
