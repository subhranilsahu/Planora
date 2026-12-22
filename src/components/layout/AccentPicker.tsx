import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Button } from '@/components/ui'
import { Dialog } from '@/components/ui/Dialog'
import { DEFAULT_HUE, useAccent } from '@/hooks/useAccent'
import { cn } from '@/lib/cn'
import { BrandMark } from './BrandMark'

const SIZE = 208
const RING = 30

const PRESETS = [
  { name: 'Blue', hue: DEFAULT_HUE },
  { name: 'Purple', hue: 268 },
  { name: 'Pink', hue: 335 },
  { name: 'Red', hue: 4 },
  { name: 'Orange', hue: 26 },
  { name: 'Green', hue: 142 },
  { name: 'Teal', hue: 178 },
]

/** A ring of hues. Drag around it (or use the arrow keys) to pick the accent colour. */
function HueWheel({ hue, onChange }: { hue: number; onChange: (hue: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)

  function pick(event: PointerEvent) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    // 0 degrees is straight up and grows clockwise, like the conic gradient below.
    onChange((Math.atan2(dx, -dy) * 180) / Math.PI + 360)
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = event.shiftKey ? 15 : 3
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') onChange(hue + step)
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') onChange(hue - step)
    else return
    event.preventDefault()
  }

  const angle = (hue * Math.PI) / 180
  const radius = SIZE / 2 - RING / 2
  const x = SIZE / 2 + radius * Math.sin(angle)
  const y = SIZE / 2 - radius * Math.cos(angle)
  const mask = `radial-gradient(circle farthest-side, transparent calc(100% - ${RING}px), #000 calc(100% - ${RING - 1}px))`

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Accent colour"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={hue}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        pick(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event)
      }}
      className="relative mx-auto cursor-pointer touch-none rounded-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
      style={{ width: SIZE, height: SIZE }}
    >
      <div
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          background:
            'conic-gradient(hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%))',
          WebkitMaskImage: mask,
          maskImage: mask,
        }}
      />
      {/* Live preview of the logo in the chosen colour. */}
      <div aria-hidden className="absolute inset-0 grid place-items-center">
        <BrandMark className="size-20" />
      </div>
      <span
        aria-hidden
        className="absolute size-7 rounded-full border-[3px] border-white shadow-float"
        style={{ left: x - 14, top: y - 14, backgroundColor: `hsl(${hue} 100% 50%)` }}
      />
    </div>
  )
}

/** Sidebar row that opens the colour wheel. The choice is remembered in this browser. */
export function AccentPicker() {
  const [open, setOpen] = useState(false)
  const { hue, setHue, reset } = useAccent()
  // The wheel only edits this draft. The app changes colour when Done is pressed; closing any other way drops it.
  const [draft, setDraft] = useState(hue)

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDraft(hue)
          setOpen(true)
        }}
        className="flex h-10 w-full items-center gap-3 rounded-control px-3 text-[0.95rem] text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <span aria-hidden className="grid size-5 place-items-center">
          <span className="size-4 rounded-full bg-accent ring-2 ring-accent/25" />
        </span>
        <span className="flex-1 text-left">Accent colour</span>
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Accent colour"
        description="Pick a colour. Buttons, highlights and the logo follow it, in light and dark mode."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDraft(DEFAULT_HUE)} disabled={draft === DEFAULT_HUE}>
              Reset to blue
            </Button>
            <Button
              onClick={() => {
                if (draft === DEFAULT_HUE) reset()
                else setHue(draft)
                setOpen(false)
              }}
            >
              Done
            </Button>
          </>
        }
      >
        {/* Only this preview follows the draft; the rest of the app keeps its colour until Done. */}
        <div className="accent-scope" style={{ ['--accent' as string]: `hsl(${draft} 100% 44%)` }}>
          <HueWheel hue={draft} onChange={(next) => setDraft(Math.round(((next % 360) + 360) % 360))} />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              aria-label={preset.name}
              aria-pressed={Math.abs(draft - preset.hue) < 2}
              onClick={() => setDraft(preset.hue)}
              className={cn(
                'size-8 rounded-full transition duration-150 hover:scale-110',
                Math.abs(draft - preset.hue) < 2 && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
              )}
              style={{ backgroundColor: `hsl(${preset.hue} 100% 44%)` }}
            />
          ))}
        </div>
      </Dialog>
    </>
  )
}
