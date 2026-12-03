import { Button, Dialog } from '@/components/ui'
import { GO_SHORTCUTS } from './shortcuts'

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key, index) => (
        <kbd
          key={index}
          className="grid h-6 min-w-6 place-items-center rounded-[6px] border border-line bg-sunken px-1.5 font-sans text-[12px] text-ink-muted"
        >
          {key}
        </kbd>
      ))}
    </span>
  )
}

function Row({ label, keys }: { label: string; keys: string[] }) {
  return (
    <li className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <span>{label}</span>
      <Keys keys={keys} />
    </li>
  )
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const modKey = isMac ? '⌘' : 'Ctrl'

export function ShortcutsHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      description="Single-letter shortcuts work when you are not typing in a field."
      footer={<Button onClick={onClose}>Done</Button>}
    >
      <ul className="divide-y divide-line">
        <Row label="New task" keys={['N']} />
        <Row label="Quick find (pages, projects, tasks)" keys={[modKey, 'K']} />
        <Row label="Quick find, alternative" keys={['/']} />
        <Row label="Show this help" keys={['?']} />
        {GO_SHORTCUTS.map((shortcut) => (
          <Row key={shortcut.to} label={`Go to ${shortcut.label}`} keys={['G', shortcut.key.toUpperCase()]} />
        ))}
      </ul>
    </Dialog>
  )
}
