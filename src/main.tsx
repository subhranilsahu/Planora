import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { readEnv } from '@/lib/env'

const root = createRoot(document.getElementById('root')!)
const env = readEnv()

// If the Supabase variables are missing, show a clear setup screen instead of
// a blank page or a cryptic crash. The app itself is only loaded when env is valid.
if (env.ok) {
  void import('@/app/App').then(({ App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
} else {
  void import('@/app/SetupRequired').then(({ SetupRequired }) => {
    root.render(
      <StrictMode>
        <SetupRequired problems={env.problems} />
      </StrictMode>,
    )
  })
}
