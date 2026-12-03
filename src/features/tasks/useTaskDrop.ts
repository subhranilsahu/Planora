import { useRef, useState, type DragEvent } from 'react'

/** Custom drag type, so only Planora tasks (not files or text) trigger drop targets. */
export const TASK_DRAG_TYPE = 'application/x-planora-task'

const isTaskDrag = (event: DragEvent) => Array.from(event.dataTransfer.types).includes(TASK_DRAG_TYPE)

export function startTaskDrag(event: DragEvent, taskId: string) {
  event.dataTransfer.setData(TASK_DRAG_TYPE, taskId)
  event.dataTransfer.effectAllowed = 'move'
}

/**
 * Turns an element into a place a task can be dropped. Spread `props` onto the
 * element; `over` is true while a task is hovering over it (for highlighting).
 */
export function useTaskDrop(onDropTask?: (taskId: string) => void) {
  const [over, setOver] = useState(false)
  const depth = useRef(0) // dragenter/leave fire for child elements too, so count them

  const props = onDropTask
    ? {
        onDragEnter(event: DragEvent) {
          if (!isTaskDrag(event)) return
          event.preventDefault()
          depth.current += 1
          setOver(true)
        },
        onDragOver(event: DragEvent) {
          if (!isTaskDrag(event)) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
        },
        onDragLeave(event: DragEvent) {
          if (!isTaskDrag(event)) return
          depth.current = Math.max(0, depth.current - 1)
          if (depth.current === 0) setOver(false)
        },
        onDrop(event: DragEvent) {
          if (!isTaskDrag(event)) return
          event.preventDefault()
          depth.current = 0
          setOver(false)
          const taskId = event.dataTransfer.getData(TASK_DRAG_TYPE)
          if (taskId) onDropTask(taskId)
        },
      }
    : {}

  return { over, props }
}
