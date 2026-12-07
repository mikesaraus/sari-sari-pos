import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exportBackup, exportProductsCsv, exportSalesCsv, importBackup, lastBackupAt } from '../lib/actions'
import { resizeKeepAspect } from '../lib/photo'
import { TEXT_SIZES, TEXT_SIZE_PX, useSettings } from '../lib/settings'
import { Button, Field, Page, PinGate, inputClass } from '../components/ui'
import { useToast } from '../lib/toast'
import { StarterProducts } from '../components/StarterProducts'

export default function Settings() {
  const { unlocked, unlock } = useSettings()
  return <PinGate unlocked={unlocked} onUnlock={unlock}><SettingsBody /></PinGate>
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 break-inside-avoid rounded-2xl bg-white p-4 shadow">
      <h2 className="mb-3 text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

function SettingsBody() {
  const { t } = useTranslation()
  const { settings, update, lock } = useSettings()
  const toast = useToast()
  const [newPin, setNewPin] = useState('')
  const [, force] = useState(0)
  const last = lastBackupAt()

  return (
    <Page title={t('nav.settings')} wide>
      <div className="lg:columns-2 lg:gap-4">
      <Section title={t('settings.store')}>
        <Field label={t('settings.storeName')}>
          <input className={inputClass} value={settings.storeName} onChange={(e) => update({ storeName: e.target.value })} />
        </Field>
      </Section>

      <Section title={t('settings.textSize')}>
        <p className="mb-3 text-slate-600">{t('settings.textSizeHint')}</p>
        <div className="grid gap-2">
          {TEXT_SIZES.map((size) => (
            // Each choice is drawn in its own size (px, not rem), so the owner sees what they get.
            <button key={size} onClick={() => update({ textSize: size })} aria-pressed={settings.textSize === size}
              className={`min-h-14 rounded-2xl border-2 px-4 py-2 text-left ${settings.textSize === size ? 'border-green-700 bg-green-50' : 'border-slate-300 bg-white'}`}>
              <div className="font-extrabold" style={{ fontSize: TEXT_SIZE_PX[size] * 1.125 }}>{settings.textSize === size ? '● ' : '○ '}{t(`settings.${size}`)}</div>
              <div className="text-slate-600" style={{ fontSize: TEXT_SIZE_PX[size] * 0.875 }}>{t(`settings.${size}Desc`)}</div>
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('settings.mode')}>
        <div className="grid gap-2 sm:grid-cols-3">
          {(['simple', 'advanced', 'expert'] as const).map((m) => (
            <button key={m} onClick={() => update({ mode: m })} className={`flex min-h-20 flex-col justify-start rounded-2xl border-2 p-2 text-left ${settings.mode === m ? 'border-green-700 bg-green-50' : 'border-slate-300 bg-white'}`}>
              <div className="text-lg font-extrabold">{settings.mode === m ? '● ' : '○ '}{t(`settings.${m}`)}</div>
              <div className="text-sm text-slate-600">{t(`settings.${m}Desc`)}</div>
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('settings.backup')}>
        <p className="mb-3">{last ? t('settings.lastBackup', { date: new Date(last).toLocaleString() }) : t('settings.neverBackedUp')}</p>
        <p className="mb-3 text-sm text-slate-600">{t('settings.backupHint')}</p>
        <div className="grid gap-2">
          <Button onClick={async () => { await exportBackup(); force((n) => n + 1); toast(t('settings.backupDone')) }}>💾 {t('settings.saveBackup')}</Button>
          <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 border-slate-300 bg-white px-4 font-bold">
            📂 {t('settings.restore')}
            <input type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file || !window.confirm(t('settings.restoreConfirm'))) return
              try { await importBackup(file); toast(t('settings.restoreDone')) } catch { toast(t('settings.restoreFailed')) }
            }} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={exportSalesCsv}>📄 {t('settings.salesCsv')}</Button>
            <Button variant="secondary" onClick={exportProductsCsv}>📄 {t('settings.productsCsv')}</Button>
          </div>
        </div>
      </Section>

      <Section title={t('products.starterTitle')}>
        <StarterProducts />
      </Section>

      <Section title={t('settings.gcash')}>
        <Field label={t('settings.gcashName')}>
          <input className={inputClass} value={settings.gcashName} onChange={(e) => update({ gcashName: e.target.value })} placeholder="Juana D. · 0917…" />
        </Field>
        {settings.gcashQr && <img src={settings.gcashQr} alt="QR" className="mx-auto mb-2 max-h-56 rounded-xl" />}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 border-slate-300 bg-white px-2 text-center font-bold">
            🖼 {t('settings.uploadQr')}
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) update({ gcashQr: await resizeKeepAspect(f) }) }} />
          </label>
          {settings.gcashQr && <Button variant="ghost" onClick={() => update({ gcashQr: '' })}>{t('common.remove')}</Button>}
        </div>
      </Section>

      <Section title={t('settings.pin')}>
        <p className="mb-3 text-sm text-slate-600">{t('settings.pinHint')}</p>
        {settings.pin ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => { lock(); toast(t('settings.locked')) }}>🔒 {t('settings.lockNow')}</Button>
            <Button variant="ghost" onClick={() => { update({ pin: '' }); toast(t('settings.pinRemoved')) }}>{t('settings.removePin')}</Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input className={inputClass} inputMode="numeric" maxLength={6} placeholder="4–6 digits" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} />
            <Button disabled={newPin.length < 4} onClick={() => { update({ pin: newPin }); setNewPin(''); toast(t('settings.pinSet')) }}>{t('settings.setPin')}</Button>
          </div>
        )}
      </Section>

      <p className="text-center text-sm text-slate-500">{t('settings.offlineNote')}</p>
      </div>
    </Page>
  )
}
