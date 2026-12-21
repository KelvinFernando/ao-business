import { render as mount } from '@solidjs/web'
import { flush, type Element } from 'solid-js'
export * from '@testing-library/dom'
const roots = new Set<() => void>()
export function render(view: () => Element) {
  const container = document.body.appendChild(document.createElement('div'))
  const dispose = mount(view, container)
  const unmount = () => {
    dispose()
    container.remove()
    roots.delete(unmount)
  }
  roots.add(unmount)
  flush()
  return { container, unmount }
}
export function act(fn: () => void | Promise<void>) {
  const result = fn()
  flush()
  return result?.then(() => flush())
}
export function cleanup() {
  for (const dispose of roots) dispose()
}
