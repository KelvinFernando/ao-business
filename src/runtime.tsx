import { createSignal, createTrackedEffect, onCleanup, untrack, type Element } from 'solid-js'
import { Portal, type JSX } from '@solidjs/web'
export { createContext, useContext, createUniqueId as useId } from 'solid-js'
export type ViewContent = Element
export type ViewElement = Element
export type CSSProperties = JSX.CSSProperties
export type PointerEvent<T> = globalThis.PointerEvent & {
  currentTarget: T
}
export type KeyboardEvent<T> = globalThis.KeyboardEvent & {
  currentTarget: T
}
export type TransitionEvent<T> = globalThis.TransitionEvent & {
  currentTarget: T
}
export function useState<T = undefined>(initial?: T | (() => T)) {
  return createSignal<T>(
    (typeof initial === 'function' ? (initial as () => T)() : (initial as T)) as Exclude<T, Function>,
    {
      ownedWrite: true,
    },
  )
}
export function useReducer<T, A>(reduce: (s: T, a: A) => T, initial: T, load: (s: T) => T) {
  const [read, write] = useState<T>(load(initial))
  return [read, (a: A) => write((s) => reduce(s, a))] as const
}
export function useRef<T>(current: T) {
  return {
    current,
  }
}
export function useEffect(fn: () => void | (() => void), deps?: () => unknown[]) {
  createTrackedEffect(() => {
    deps?.()
    const dispose = untrack(fn)
    return dispose
  })
}
export const useLayoutEffect = useEffect
/** Timers by key that stop with their component. Starting a key again replaces its timer. */
export function useTimers() {
  const timers = new Map<number, number>()
  const clear = (key: number) => window.clearTimeout(timers.get(key))
  onCleanup(() => timers.forEach((timer) => window.clearTimeout(timer)))
  return {
    clear,
    start(key: number, fn: () => void, ms: number) {
      clear(key)
      timers.set(key, window.setTimeout(fn, ms))
    },
  }
}
export function createPortal(children: Element, mount: HTMLElement) {
  return <Portal mount={mount}>{children}</Portal>
}
const [route, setRoute] = createSignal(window.location.hash, {
  ownedWrite: true,
})
let navigation = 'POP'
window.addEventListener('popstate', () => {
  navigation = 'POP'
  setRoute(location.hash)
})
window.addEventListener('hashchange', () => {
  if (location.hash !== route()) {
    navigation = 'POP'
    setRoute(location.hash)
  }
})
export function useNavigationType() {
  return navigation
}
export function useLocation() {
  const url = new URL(window.location.hash.slice(1) || '/', window.location.origin)
  return {
    hash: url.hash,
    pathname: url.pathname,
    search: url.search,
    state: history.state?.usr ?? history.state,
    key: window.location.hash,
  }
}
export function useNavigate() {
  return (
    to: string,
    options: {
      replace?: boolean
      state?: unknown
    } = {},
  ) => {
    navigation = options.replace ? 'REPLACE' : 'PUSH'
    history[options.replace ? 'replaceState' : 'pushState'](options.state ?? null, '', '#' + to)
    setRoute(location.hash)
  }
}
export function Navigate(props: { to: string; replace?: boolean; state?: unknown }) {
  const go = useNavigate()
  queueMicrotask(() => go(props.to, props))
  return null
}
export function HashRouter(props: { children: Element }) {
  return (
    <>
      {() => {
        route()
        return untrack(() => props.children)
      }}
    </>
  )
}
