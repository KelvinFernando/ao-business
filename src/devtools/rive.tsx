import wasmUrl from '@rive-app/canvas-lite/rive.wasm?url'
import fallbackUrl from '@rive-app/canvas-lite/rive_fallback.wasm?url'
import { createSignal, createTrackedEffect } from 'solid-js'
import type { Rive, RiveParameters } from '@rive-app/canvas-lite'
export function useRive(options: Omit<RiveParameters, 'canvas'>) {
  const [instance, set] = createSignal<Rive | undefined>(undefined, {
    ownedWrite: true,
  })
  function RiveComponent() {
    let canvas!: HTMLCanvasElement
    createTrackedEffect(() => {
      let gone = false
      let loading = false
      let loaded = false
      let animation: Rive | undefined
      const load = async () => {
        loading = true
        const { Rive, RuntimeLoader, Layout, Fit } = await import('@rive-app/canvas-lite')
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
            if (gone) return
            loaded = true
            animation?.resizeDrawingSurfaceToCanvas()
            set(animation)
          },
        })
      }
      // Phones hide the badge, so the runtime downloads only once the canvas has a size.
      const observer = new ResizeObserver(() => {
        if (loaded) animation?.resizeDrawingSurfaceToCanvas()
        else if (!loading && canvas.clientWidth) load()
      })
      observer.observe(canvas)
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
