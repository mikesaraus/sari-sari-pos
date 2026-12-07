import { useSyncExternalStore } from 'react'

/** Tablets in landscape and computers. Same width as Tailwind's `lg:` (64rem = 1024px; media queries ignore the Screen size setting). */
const WIDE = '(min-width: 64rem)'

const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

/** True on wide screens, where Sell shows the cart beside the products. */
export function useWide() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches)
}
