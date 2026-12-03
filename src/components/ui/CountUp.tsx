import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion/react'

/** A number that counts up (or down) to its value whenever it changes. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    const controls = animate(current.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        current.current = latest
        setShown(Math.round(latest))
      },
    })
    return () => controls.stop()
  }, [value])

  return <span className={className}>{shown}</span>
}
