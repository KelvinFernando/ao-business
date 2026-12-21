import { Toast as UiToast, ToastRegion, ToastTitle } from '@ui-sdk/solid/toast'
export function Toasts() {
  return (
    <ToastRegion side="top" align="center" maxVisible={1} class="toast-region">
      {() => (
        <UiToast class="toast">
          <ToastTitle />
        </UiToast>
      )}
    </ToastRegion>
  )
}
