import { useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useIsDark, useTheme } from '@/hooks/useTheme'

/** Where the cord ends and the pull-knob starts, measured from the top of the screen. */
const CORD = 112
/** The knob (an egg inside a round halo) is 36px; its top edge sits 5px below the halo's. */
const KNOB = 36
const KNOB_TOP = CORD - 5
/** How far the cord can be pulled. */
const PULL = 36
/** Pull further than this and letting go flips the theme. */
const TRIGGER = 22

/**
 * A lamp pull-cord hanging from the top-right edge: a long thin brown cord ending in an
 * egg-shaped knob with a pale halo. Pull it down and let go (or tap it, or press Enter)
 * to switch between light and dark. It springs back and sways for a moment, and in dark
 * mode the knob glows like a lit bulb.
 */
export function LampSwitch() {
  const { setTheme } = useTheme()
  const isDark = useIsDark()
  const y = useMotionValue(0)
  const swing = useMotionValue(0)
  const cordHeight = useTransform(y, (value) => CORD + value)
  /** Finger or mouse is down on the bead: show the circle around it. */
  const [pressed, setPressed] = useState(false)
  /** Bumped on every switch so a fresh ring ripples out. */
  const [pulse, setPulse] = useState(0)

  function toggle() {
    setPulse((count) => count + 1)
    setTheme(isDark ? 'light' : 'dark')
    // A little pendulum sway after the pull.
    void animate(swing, [0, 5, -4, 3, -2, 1, 0], { duration: 1.4, ease: 'easeOut' })
  }

  /** A short automatic tug, used for taps and the keyboard. */
  function tug() {
    void animate(y, PULL * 0.75, { duration: 0.1 }).then(() =>
      animate(y, 0, { type: 'spring', stiffness: 320, damping: 9 }),
    )
    toggle()
  }

  return (
    <motion.div
      className="pointer-events-none fixed right-5 top-0 z-[35] w-9"
      style={{ height: KNOB_TOP + KNOB, rotate: swing, transformOrigin: '18px 0px' }}
    >
      {/* The cord */}
      <motion.div
        aria-hidden
        style={{
          height: cordHeight,
          background: isDark
            ? 'linear-gradient(90deg, #8b7d6c, #cdbfae 50%, #8b7d6c)'
            : 'linear-gradient(90deg, #4d4032, #8d7b66 50%, #4d4032)',
        }}
        className="absolute left-[16.5px] top-0 w-[3px] rounded-b-full"
      />

      <motion.button
        type="button"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        drag="y"
        dragConstraints={{ top: 0, bottom: PULL }}
        dragElastic={0.25}
        dragSnapToOrigin
        style={{ y, top: KNOB_TOP }}
        onDragEnd={(_, info) => {
          setPressed(false)
          if (info.offset.y > TRIGGER) toggle()
        }}
        onTap={tug}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            tug()
          }
        }}
        className="pointer-events-auto absolute left-0 grid size-9 cursor-grab touch-none place-items-center rounded-full active:cursor-grabbing"
      >
        {/* A circle around the bead while it is held */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-yellow-300 transition-opacity duration-150"
          style={{ opacity: pressed ? 1 : 0 }}
        />
        {/* A ring that ripples out on every switch */}
        {pulse > 0 && (
          <motion.span
            key={pulse}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-yellow-300"
            initial={{ scale: 0.7, opacity: 0.9 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        )}
        {/* The bead, glowing yellow */}
        <span
          aria-hidden
          className="size-5 rounded-full transition-shadow duration-300"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #fef9c3 0%, #fde047 55%, #eab308 100%)',
            boxShadow: isDark
              ? '0 0 18px 5px rgb(250 204 21 / 0.75)'
              : '0 0 12px 3px rgb(250 204 21 / 0.6)',
          }}
        />
      </motion.button>
    </motion.div>
  )
}
