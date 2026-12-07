import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { peso } from '../lib/money'
import { ToastContext, type ToastUndo } from '../lib/toast'

/* Design rules: big targets (≥56px), icon + text label, high contrast, no hidden menus. */

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'warning'
const variants: Record<Variant, string> = {
  primary: 'bg-green-700 text-white active:bg-green-800 disabled:bg-slate-300',
  secondary: 'bg-white text-slate-900 border-2 border-slate-300 active:bg-slate-100 disabled:text-slate-400',
  danger: 'bg-red-600 text-white active:bg-red-700',
  warning: 'bg-amber-400 text-slate-900 active:bg-amber-500',
  ghost: 'bg-transparent text-slate-700 active:bg-slate-200',
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...props} className={`min-h-14 rounded-2xl px-5 py-3 font-bold transition-colors ${variants[variant]} ${className}`} />
}

/** `wide` lets a page use more of a tablet or desktop screen (1024px and up); `full` uses all of it. Phones look the same. */
export function Page({ title, children, back = true, right, wide }: { title: string; children: ReactNode; back?: boolean; right?: ReactNode; wide?: boolean | 'full' }) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const width = `max-w-3xl ${wide === 'full' ? 'lg:max-w-none' : wide ? 'lg:max-w-7xl' : ''}`
  return (
    // The green header always spans the whole screen; its contents and the page line up in the same column.
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 bg-green-700 text-white shadow">
        <div className={`mx-auto flex items-center gap-2 px-3 py-2 ${width}`}>
          {back && (
            <button onClick={() => navigate(-1)} className="min-h-14 rounded-xl px-3 text-lg font-bold active:bg-green-800" aria-label={t('common.back')}>
              ← {t('common.back')}
            </button>
          )}
          <h1 className="flex-1 truncate px-2 text-xl font-extrabold">{title}</h1>
          {right}
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 p-3 pb-32 ${width}`}>{children}</main>
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useTranslation()
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[95dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center gap-2">
          <h2 className="flex-1 text-2xl font-extrabold">{title}</h2>
          <Button variant="secondary" onClick={onClose}>✕ {t('common.close')}</Button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1 block font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-slate-600">{hint}</span>}
    </label>
  )
}

export const inputClass = 'w-full min-h-14 rounded-xl border-2 border-slate-300 bg-white px-4 text-lg focus:border-green-700 focus:outline-none'

/* ---------- Number keypad: avoids the tiny phone keyboard ---------- */

/** `code` keeps every digit as typed (PINs like 0123); otherwise a leading 0 is replaced, as for amounts. */
export function AmountPad({ value, onChange, allowDecimal = true, code = false }: { value: string; onChange: (v: string) => void; allowDecimal?: boolean; code?: boolean }) {
  const press = (k: string) => {
    if (k === '⌫') return onChange(value.slice(0, -1))
    if (k === 'C') return onChange('')
    if (k === '.' && (code || !allowDecimal || value.includes('.'))) return
    if (value.includes('.') && value.split('.')[1].length >= 2) return
    if (value.length >= 9) return
    onChange(value === '0' && k !== '.' && !code ? k : value + k)
  }
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', allowDecimal && !code ? '.' : 'C', '0', '⌫']
  return (
    <div className="grid grid-cols-3 gap-2">
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => press(k)} className="min-h-16 rounded-2xl border-2 border-slate-300 bg-white text-3xl font-bold active:bg-slate-200">
          {k}
        </button>
      ))}
    </div>
  )
}

export function AmountDisplay({ value, label }: { value: string; label?: string }) {
  return (
    <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-right">
      {label && <div className="text-left text-sm font-bold text-slate-600">{label}</div>}
      <div className="text-5xl font-extrabold tabular-nums">{peso(Math.round(parseFloat(value || '0') * 100))}</div>
    </div>
  )
}

/* ---------- Toast with Undo (instead of scary "Are you sure?" dialogs) ---------- */

interface ToastState { id: number; message: string; undo?: ToastUndo }

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number>(0)
  const show = useCallback((message: string, undo?: ToastUndo) => {
    window.clearTimeout(timer.current)
    setToast({ id: Date.now(), message, undo })
    timer.current = window.setTimeout(() => setToast(null), undo ? 8000 : 3000)
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        // Sits above the sticky Pay/Save bars, and taps pass through it (except Undo) so it never blocks the next sale.
        // Layered below modals (z-40), so an open modal covers it and its keypad can't be mistaken for Undo.
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[35] flex justify-center px-3" role="status">
          <div className="flex w-full max-w-lg items-center gap-3 rounded-2xl bg-slate-900/95 p-3 text-white shadow-xl">
            <span className="flex-1 text-lg font-bold">✓ {toast.message}</span>
            {toast.undo && (
              <Button variant="warning" className="pointer-events-auto" onClick={async () => { await toast.undo?.(); setToast(null) }}>
                ↶ {t('common.undo')}
              </Button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}

/* ---------- PIN pad for owner-only screens ---------- */

export function PinGate({ children, unlocked, onUnlock }: { children: ReactNode; unlocked: boolean; onUnlock: (pin: string) => boolean }) {
  const { t } = useTranslation()
  if (unlocked) return <>{children}</>
  return <Page title={t('pin.title')}><PinPrompt onUnlock={onUnlock} /></Page>
}

/** The PIN pad on its own, for use inside a Modal. */
export function PinPrompt({ onUnlock }: { onUnlock: (pin: string) => boolean }) {
  const { t } = useTranslation()
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const submit = (p: string) => {
    if (!onUnlock(p)) { setError(true); setPin('') }
  }
  return (
    <div className="mx-auto max-w-sm">
      <p className="mb-3 text-lg">{t('pin.prompt')}</p>
      {/* Fixed height so the pad doesn't jump when the first dot appears. */}
      <div className="mb-3 flex h-20 items-center justify-center rounded-2xl bg-slate-100 text-5xl leading-none tracking-[0.5em]" aria-live="polite">{'•'.repeat(pin.length)}</div>
      {error && <p className="mb-3 text-lg font-bold text-red-600">{t('pin.wrong')}</p>}
      <AmountPad allowDecimal={false} code value={pin} onChange={(v) => { setError(false); setPin(v.slice(0, 6)) }} />
      <Button className="mt-3 w-full text-xl" disabled={pin.length < 4} onClick={() => submit(pin)}>{t('common.ok')}</Button>
    </div>
  )
}

/** "Removed (n)" at the bottom of a list: tap to show removed items, each with a big Restore button. Hidden when empty. */
export function RemovedSection({ items }: { items: { id: string; label: string; detail?: string; onRestore: () => void }[] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  if (!items.length) return null
  return (
    <section className="mt-8">
      <Button variant="secondary" className="w-full border-dashed text-slate-700" aria-expanded={open} onClick={() => setOpen(!open)}>
        🗂 {t('common.removedList', { count: items.length })} {open ? '▲' : '▼'}
      </Button>
      {open && (
        <ul className="mt-2 grid gap-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-2 rounded-2xl bg-slate-200 p-2 pl-4">
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-bold text-slate-700">{i.label}</div>
                {i.detail && <div className="text-slate-600">{i.detail}</div>}
              </div>
              <Button variant="secondary" onClick={i.onRestore}>↩ {t('common.restore')}</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ProductImage({ photo, name, className = '' }: { photo?: string; name: string; className?: string }) {
  if (photo) return <img src={photo} alt="" className={`aspect-square w-full rounded-xl object-cover ${className}`} />
  // Colored initials so items are still easy to tell apart without a photo.
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'
  return (
    <div className={`flex aspect-square w-full items-center justify-center rounded-xl text-3xl font-extrabold text-white ${className}`} style={{ background: `hsl(${hue} 55% 42%)` }}>
      {initials}
    </div>
  )
}
