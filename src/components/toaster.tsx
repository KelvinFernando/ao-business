import { Toast as UiToast, ToastRegion, ToastTitle } from '@ui-sdk/react/toast'

export function Toasts() {
  return <ToastRegion side="top" align="center" maxVisible={1} className="toast-region">{() => <UiToast className="toast"><ToastTitle/></UiToast>}</ToastRegion>
}
