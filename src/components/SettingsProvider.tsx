import { useState, type ReactNode } from 'react'
import { SETTINGS_KEY, SettingsContext, applyTextSize, loadSettings, type Settings, type SettingsCtx } from '../lib/settings'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings)
  const [ownerSession, setOwnerSession] = useState(false)

  const update = (patch: Partial<Settings>) => {
    if (patch.pin) setOwnerSession(true) // whoever just set the PIN stays unlocked
    if (patch.textSize) applyTextSize(patch.textSize)
    setSettings((s) => {
      const next = { ...s, ...patch }
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
      return next
    })
  }

  const value: SettingsCtx = {
    settings,
    update,
    advanced: settings.mode !== 'simple',
    expert: settings.mode === 'expert',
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
