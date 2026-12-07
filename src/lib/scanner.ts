/**
 * Camera barcode reading. Uses the phone's built-in BarcodeDetector (Chrome on Android) when it exists,
 * otherwise loads a bundled ZXing WebAssembly reader (iPhone, Firefox). The .wasm file ships with the app
 * (no CDN), so scanning keeps working offline once it has been used.
 */

export interface Detector { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }

interface NativeDetectorClass {
  new (opts: { formats: string[] }): Detector
  getSupportedFormats(): Promise<string[]>
}

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'itf']

let cached: Promise<Detector> | undefined

export function getDetector(): Promise<Detector> {
  cached ??= (async () => {
    const Native = (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector
    if (Native) {
      const supported = await Native.getSupportedFormats().catch(() => [] as string[])
      const formats = FORMATS.filter((f) => supported.includes(f))
      if (formats.includes('ean_13')) return new Native({ formats })
    }
    const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
      import('barcode-detector/ponyfill'),
      import('zxing-wasm/reader/zxing_reader.wasm?url'),
    ])
    prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } })
    return new BarcodeDetector({ formats: FORMATS as never })
  })()
  cached.catch(() => { cached = undefined }) // try again next time
  return cached
}
