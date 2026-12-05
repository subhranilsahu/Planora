import { useEffect, useState } from 'react'
import { Button } from '@/components/ui'

/** Chrome and Edge (Android and desktop) hand us this event when the app can be installed. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * "Install app" button, for phones and tablets only (touch screens). It appears when the browser
 * says Planora can be installed (Android Chrome) and the app is not installed yet.
 * On iPhone there is no such event: use Share, then Add to Home Screen.
 */
export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)

  useEffect(() => {
    // Desktop browsers keep their own install icon in the address bar; this button is not shown there.
    if (!window.matchMedia('(hover: none) and (pointer: coarse)').matches) return
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => setPrompt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!prompt) return null

  return (
    <Button
      variant="secondary"
      size="sm"
      className="w-full"
      onClick={async () => {
        await prompt.prompt()
        await prompt.userChoice
        // An event can be used only once; a new one arrives if the person dismissed it.
        setPrompt(null)
      }}
    >
      Install app
    </Button>
  )
}
