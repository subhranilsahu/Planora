import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { BrandMark } from '@/components/layout/BrandMark'

const EASE = [0.22, 1, 0.36, 1] as const

/** Two looks for the auth screens. Blue is the default for all of them; pass variant="red" to switch one. */
const THEMES = {
  red: {
    gradient: [
      'radial-gradient(70% 55% at 88% 40%, rgb(255 255 255 / 0.6), transparent 70%)',
      'radial-gradient(50% 40% at 100% 0%, rgb(255 255 255 / 0.35), transparent 70%)',
      'linear-gradient(160deg, #ff3b30 0%, #e0160f 50%, #8c0a06 100%)',
    ].join(', '),
    accent: '#e5251b',
    accentText: 'light-dark(#c01a11, #ff8178)',
    accentSoft: 'rgb(229 37 27 / 0.1)',
    glow: 'radial-gradient(closest-side, rgb(255 107 94 / 0.6), transparent)',
    shadow: '0 18px 40px -12px rgb(90 0 0 / 0.5)',
  },
  blue: {
    gradient: [
      'radial-gradient(70% 55% at 88% 40%, rgb(255 255 255 / 0.5), transparent 70%)',
      'radial-gradient(50% 40% at 100% 0%, rgb(255 255 255 / 0.3), transparent 70%)',
      'linear-gradient(160deg, #3aa0ff 0%, #0071e3 50%, #0a2a8a 100%)',
    ].join(', '),
    accent: '#0071e3',
    accentText: 'light-dark(#005bb8, #5cabff)',
    accentSoft: 'rgb(0 113 227 / 0.1)',
    glow: 'radial-gradient(closest-side, rgb(90 200 250 / 0.6), transparent)',
    shadow: '0 18px 40px -12px rgb(0 20 90 / 0.5)',
  },
} as const

/** Little task cards that float on the brand panel. Decorative only. */
const PREVIEW = [
  { text: 'Plan the week', done: true, className: 'left-[8%] top-[18%]', rotate: '-4deg', delay: 0.3 },
  { text: 'Design review at 4:00', done: false, className: 'right-[8%] top-[40%]', rotate: '3deg', delay: 0.45 },
  { text: 'Ship portfolio v1', done: true, className: 'left-[14%] top-[62%]', rotate: '2deg', delay: 0.6 },
]

/** Shared frame for login, signup and password screens: a brand panel on desktop, a header and sheet on phones. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  variant = 'blue',
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
  variant?: keyof typeof THEMES
}) {
  const theme = THEMES[variant]
  // On these screens the accent follows the variant, so buttons and links match the artwork.
  const accentVars = { '--accent': theme.accent, '--accent-text': theme.accentText, '--accent-soft': theme.accentSoft } as CSSProperties

  // Lets index.css enlarge everything on a phone showing the desktop site (see "html[data-auth]" there).
  useEffect(() => {
    document.documentElement.dataset.auth = ''
    return () => {
      delete document.documentElement.dataset.auth
    }
  }, [])

  return (
    <main className="accent-scope flex min-h-dvh flex-col md:grid md:grid-cols-[1.05fr_1fr]" style={accentVars}>
      {/* Phone header: logo and tagline on the gradient */}
      <header
        className="relative overflow-hidden px-6 pb-14 pt-[max(2.25rem,env(safe-area-inset-top))] text-white md:hidden"
        style={{ backgroundImage: theme.gradient }}
      >
        {/* A radial gradient, not blur-3xl: big blurs are what make Android phones stutter. */}
        <div
          className="absolute -right-12 -top-12 size-64 rounded-full"
          style={{ backgroundImage: 'radial-gradient(closest-side, rgb(255 255 255 / 0.4), transparent)' }}
        />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="relative"
        >
          <div className="flex items-center gap-3">
            <BrandMark className="size-11" />
            <span className="font-display text-2xl">Planora</span>
          </div>
          <p className="mt-5 max-w-[16rem] font-display text-2xl leading-snug">A calm place to plan your days.</p>
        </motion.div>
      </header>

      {/* Brand panel (desktop only) */}
      <section
        aria-hidden
        className="relative hidden overflow-hidden md:block"
        style={{
          backgroundImage: `radial-gradient(rgb(255 255 255 / 0.1) 1px, transparent 1px), ${theme.gradient}`,
          backgroundSize: '22px 22px, auto, auto, auto',
        }}
      >
        <div className="glow-pan absolute -left-32 -top-32 size-[40rem]" style={{ backgroundImage: theme.glow }} />
        <div
          className="glow-pan absolute -bottom-44 -right-32 size-[38rem] [animation-delay:-6s]"
          style={{ backgroundImage: 'radial-gradient(closest-side, rgb(255 255 255 / 0.3), transparent)' }}
        />

        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <BrandMark className="size-10" />
            <span className="font-display text-2xl">Planora</span>
          </div>

          {PREVIEW.map((card) => (
            <motion.div
              key={card.text}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: card.delay, ease: EASE }}
              className={`absolute ${card.className}`}
            >
              <div
                className="auth-chip drift flex items-center gap-3 rounded-card px-4 py-3 text-white"
                style={{ ['--r' as string]: card.rotate, animationDelay: `${card.delay * 3}s`, boxShadow: theme.shadow }}
              >
                <span
                  className={`grid size-5 place-items-center rounded-full border-2 ${
                    card.done ? 'border-transparent text-white' : 'border-white/80'
                  }`}
                  style={card.done ? { backgroundColor: theme.accent } : undefined}
                >
                  {card.done && (
                    <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 8.5l3 3 6-7" />
                    </svg>
                  )}
                </span>
                <span className={card.done ? 'line-through opacity-80' : ''}>{card.text}</span>
              </div>
            </motion.div>
          ))}

          <div className="relative">
            <p className="max-w-sm font-display text-4xl leading-tight">A calm place to plan your days.</p>
            <p className="mt-3 max-w-xs text-base text-white/75">Tasks, reminders and a calendar, without the noise.</p>
          </div>
        </div>
      </section>

      {/* Form: a rounded sheet that overlaps the header on phones */}
      <section className="auth-sheet relative -mt-7 flex-1 rounded-t-[28px] px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-8 sm:px-8 md:mt-0 md:grid md:place-items-center md:rounded-none md:py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05, ease: EASE }}
          className="auth-card card-gradient mx-auto w-full max-w-sm rounded-[28px] md:max-w-md md:p-9 md:shadow-card"
        >
          <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
          <p className="mt-2 text-base text-ink-muted">{subtitle}</p>

          <div className="mt-7">{children}</div>
          <p className="mt-8 text-base text-ink-muted">{footer}</p>
        </motion.div>
      </section>
    </main>
  )
}
