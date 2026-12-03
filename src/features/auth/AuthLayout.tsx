import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { BrandMark } from '@/components/layout/BrandMark'

/** Shared frame for the login and signup screens: one calm, centered card. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center text-center">
          <BrandMark className="size-14" />
          <h1 className="mt-6 font-display text-4xl">{title}</h1>
          <p className="mt-2 text-lg text-ink-muted">{subtitle}</p>
        </div>

        <div className="mt-8 card-gradient rounded-card border border-line p-6 shadow-card sm:p-8">{children}</div>
        <p className="mt-6 text-center text-base text-ink-muted">{footer}</p>
      </motion.div>
    </main>
  )
}
