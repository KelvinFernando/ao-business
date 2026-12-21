import wasmUrl from '@rive-app/webgl2/rive.wasm?url'
import fallbackUrl from '@rive-app/webgl2/rive_fallback.wasm?url'
import { createSignal, createTrackedEffect } from 'solid-js'
import type { Rive, RiveParameters } from '@rive-app/webgl2'
export function useRive(options: Omit<RiveParameters, 'canvas'>) {
  const [instance, set] = createSignal<Rive | undefined>(undefined, {
    ownedWrite: true,
  })
  function RiveComponent() {
    let canvas!: HTMLCanvasElement
    createTrackedEffect(() => {
      let gone = false
      let animation: Rive | undefined
      const observer = new ResizeObserver(() => animation?.resizeDrawingSurfaceToCanvas())
      import('@rive-app/webgl2').then(({ Rive, RuntimeLoader, Layout, Fit }) => {
        if (gone) return
        RuntimeLoader.setWasmUrl(wasmUrl)
        RuntimeLoader.setWasmFallbackUrl(fallbackUrl)
        animation = new Rive({
          ...options,
          canvas,
          layout: new Layout({
            fit: Fit.Contain,
          }),
          onLoad() {
            if (!gone) {
              observer.observe(canvas)
              set(animation)
            }
          },
        })
      })
      return () => {
        gone = true
        observer.disconnect()
        animation?.cleanup()
      }
    })
    return (
      <canvas
        style={{
          width: '100%',
          height: '100%',
        }}
        ref={(el) => {
          canvas = el
        }}
      />
    )
  }
  return {
    RiveComponent,
    get rive() {
      return instance()
    },
  }
}
