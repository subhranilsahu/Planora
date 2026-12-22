/**
 * The Planora logo mark: the letter P built from a reminder.
 * The stem is a plain line and the bowl is a reminder circle with a tick in it.
 */
export function BrandMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--accent-fill)" />
      {/* Stem of the P */}
      <path d="M11 7.5V25" fill="none" stroke="var(--accent-ink)" strokeWidth="2.8" strokeLinecap="round" />
      {/* Bowl of the P: a reminder circle that touches the stem */}
      <circle cx="17" cy="13.5" r="6" fill="none" stroke="var(--accent-ink)" strokeWidth="2.8" />
      {/* The tick inside, soft so the P still reads first */}
      <path
        d="M14.4 13.7l1.9 1.9 3.3-3.8"
        fill="none"
        stroke="var(--accent-ink)"
        strokeOpacity="0.85"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
