import { createContext, useCallback, useEffect, useLayoutEffect, useRef } from 'react'

export type DialogClose = (action?: () => void) => void
export const DialogCloseContext = createContext<DialogClose>(() => {})

const outsideRect = (event: PointerEvent, element: HTMLElement) => {
  const rect = element.getBoundingClientRect()
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
}

export function useTopLayerDialog(onClose: () => void, { lightDismiss = false } = {}) {
  const ref = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  const actionRef = useRef<(() => void) | null>(null)
  const closingRef = useRef(false)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  const closeWith = useCallback<DialogClose>((action) => {
    const dialog = ref.current
    if (!dialog?.open || closingRef.current) return
    closingRef.current = true
    actionRef.current = action ?? null
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    const settled = animations.length ? Promise.race([Promise.allSettled(animations.map((animation) => animation.finished)), new Promise((resolve) => window.setTimeout(resolve, 1000))]) : Promise.resolve()
    void settled.then(() => {
      closingRef.current = false
      if (!dialog.isConnected || !dialog.hasAttribute('data-closing')) return
      dialog.removeAttribute('data-closing')
      dialog.close()
    })
  }, [])
  /* Layout effect, not a passive one: when the parent unmounts an open dialog (for example the industry browser
     after a choice), this cleanup runs before React removes the node, so close() still returns focus to the opener. */
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (lightDismiss) dialog.setAttribute('closedby', 'any')
    if (!dialog.open) dialog.showModal()
    /* Esc, the back gesture and closedby light dismiss arrive as cancel: route them through the animated close. */
    const onCancel = (event: Event) => { event.preventDefault(); closeWith() }
    /* A dialog closed by StrictMode's effect replay is already open again when its close event lands; ignore it. */
    const onNativeClose = () => {
      if (dialog.open) return
      const action = actionRef.current ?? onCloseRef.current
      actionRef.current = null
      action()
    }
    let pressedOutside = false
    const onPointerDown = (event: PointerEvent) => { pressedOutside = outsideRect(event, dialog) }
    const onPointerUp = (event: PointerEvent) => { if (pressedOutside && outsideRect(event, dialog)) closeWith() }
    /* Safari has no closedby yet: light dismiss by testing the pointer position (press and release outside). */
    const fallbackDismiss = lightDismiss && !('closedBy' in HTMLDialogElement.prototype)
    dialog.addEventListener('cancel', onCancel)
    dialog.addEventListener('close', onNativeClose)
    if (fallbackDismiss) { dialog.addEventListener('pointerdown', onPointerDown); dialog.addEventListener('pointerup', onPointerUp) }
    return () => {
      dialog.removeEventListener('cancel', onCancel)
      dialog.removeEventListener('close', onNativeClose)
      if (fallbackDismiss) { dialog.removeEventListener('pointerdown', onPointerDown); dialog.removeEventListener('pointerup', onPointerUp) }
      if (dialog.open) dialog.close()
    }
  }, [closeWith, lightDismiss])
  return { ref, closeWith }
}
