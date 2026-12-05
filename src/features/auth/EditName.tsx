import { useState } from 'react'
import { PencilIcon } from '@/components/icons'
import { Button, Dialog, Input } from '@/components/ui'
import { useAuth } from './AuthProvider'
import { fieldErrors, renameSchema } from './schemas'

/** A small pencil next to the name in the sidebar. Opens a dialog to change the display name. */
export function EditName({ current }: { current: string }) {
  const { updateDisplayName } = useAuth()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(current)
  const [error, setError] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)

  function close() {
    if (busy) return
    setOpen(false)
    setError(undefined)
  }

  async function save() {
    const parsed = renameSchema.safeParse({ displayName: name })
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).displayName)
      return
    }
    setBusy(true)
    setError(undefined)
    const result = await updateDisplayName(parsed.data.displayName)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        aria-label="Edit name"
        onClick={() => {
          setName(current)
          setOpen(true)
        }}
        className="grid size-6 shrink-0 place-items-center rounded-full text-ink-faint transition-colors hover:bg-sunken hover:text-ink"
      >
        <PencilIcon className="size-3.5" />
      </button>

      <Dialog
        open={open}
        onClose={close}
        title="Edit your name"
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void save()} loading={busy}>
              Save
            </Button>
          </>
        }
      >
        <Input
          label="Name"
          value={name}
          autoComplete="name"
          error={error}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void save()
          }}
        />
      </Dialog>
    </>
  )
}
