import { useState } from 'react'
import { Button, Dialog, Input } from '@/components/ui'
import { useAuth } from './AuthProvider'

const CONFIRM_WORD = 'delete'

/**
 * "Delete account" in the sidebar. Opens a dialog that asks the person to type a word first,
 * because this removes every task, project and tag and cannot be undone. The same email can
 * sign up again afterwards as a fresh account.
 */
export function DeleteAccount({ onOpen }: { onOpen?: () => void }) {
  const { deleteAccount } = useAuth()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()

  function close() {
    if (busy) return
    setOpen(false)
    setTyped('')
    setError(undefined)
  }

  async function confirm() {
    setBusy(true)
    setError(undefined)
    const result = await deleteAccount()
    // On success the route guard moves to the login page, so only failures need handling here.
    if (!result.ok) {
      setError(result.error)
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          onOpen?.()
          setOpen(true)
        }}
        className="px-2 text-left text-[12px] text-ink-faint transition-colors hover:text-danger"
      >
        Delete account
      </button>

      <Dialog
        open={open}
        onClose={close}
        title="Delete your account?"
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void confirm()} loading={busy} disabled={typed.trim().toLowerCase() !== CONFIRM_WORD}>
              Delete forever
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <p className="text-base text-ink-muted">
            This permanently deletes your account and every task, project and tag in it. It cannot be undone. You can
            sign up again later with the same email, but you will start with an empty account.
          </p>
          {error && (
            <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          <Input
            label={`Type "${CONFIRM_WORD}" to confirm`}
            value={typed}
            autoComplete="off"
            autoCapitalize="none"
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
      </Dialog>
    </>
  )
}
