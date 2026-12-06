import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates PNG app icons from public/favicon.svg. Run `npm run icons` after changing the SVG.
// The maskable and Apple icons are padded onto the brand green so Android's mask and
// iOS's rounding never show transparent (black) corners. 0.15 padding keeps the store inside
// the maskable safe zone (a circle with 40% radius).
const green = { background: '#15803d', fit: 'contain' } as const

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.15, resizeOptions: green },
    apple: { ...minimal2023Preset.apple, padding: 0.15, resizeOptions: green },
  },
  images: ['public/favicon.svg'],
})
