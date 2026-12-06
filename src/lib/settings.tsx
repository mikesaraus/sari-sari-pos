import { createContext, useContext, useState, type ReactNode } from 'react'

export interface Settings {
  storeName: string
  mode: 'simple' | 'advanced'
  pin: string // empty = no PIN. Protects editing, settings and reports.
  gcashQr: string // data URL of the owner's GCash/Maya QR code
  gcashName: string
}

const DEFAULTS: Settings = { storeName: 'My Store', mode: 'simple', pin: '', gcashQr: '', gcashName: '' }
const KEY = 'settings'

function load(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return DEFAULTS
  }
}

interface Ctx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  advanced: boolean
  /** True when no PIN is set, or the owner entered it this session. */
  unlocked: boolean
  unlock: (pin: string) => boolean
  lock: () => void
}

const SettingsContext = createContext<Ctx | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(load)
  const [ownerSession, setOwnerSession] = useState(false)

  const update = (patch: Partial<Settings>) => {
    if (patch.pin) setOwnerSession(true) // whoever just set the PIN stays unlocked
    setSettings((s) => {
      const next = { ...s, ...patch }
      localStorage.setItem(KEY, JSON.stringify(next))
      return next
    })
  }

  const value: Ctx = {
    settings,
    update,
    advanced: settings.mode === 'advanced',
    unlocked: !settings.pin || ownerSession,
    unlock: (pin) => {
      const ok = pin === settings.pin
      if (ok) setOwnerSession(true)
      return ok
    },
    lock: () => setOwnerSession(false),
  }
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be inside SettingsProvider')
  return ctx
}
