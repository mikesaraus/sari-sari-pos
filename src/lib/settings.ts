import { createContext, useContext } from 'react'

export interface Settings {
  storeName: string
  mode: 'simple' | 'advanced'
  pin: string // empty = no PIN. Protects editing, settings and reports.
  gcashQr: string // data URL of the owner's GCash/Maya QR code
  gcashName: string
}

export const DEFAULTS: Settings = { storeName: 'My Store', mode: 'simple', pin: '', gcashQr: '', gcashName: '' }
export const SETTINGS_KEY = 'settings'

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }
  } catch {
    return DEFAULTS
  }
}

export interface SettingsCtx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  advanced: boolean
  /** True when no PIN is set, or the owner entered it this session. */
  unlocked: boolean
  unlock: (pin: string) => boolean
  lock: () => void
}

export const SettingsContext = createContext<SettingsCtx | null>(null)

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be inside SettingsProvider')
  return ctx
}
