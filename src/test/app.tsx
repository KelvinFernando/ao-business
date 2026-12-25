import App from '../App'
import { act, render, waitFor } from './solid'

export const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

const hasHeading = () => {
  if (!document.querySelector('#main-content h1')) throw new Error(`${currentRouteId()} has not rendered its heading`)
}

/** Lets timers and effects run, then waits for the route's screen. A screen loads its code on the first visit. */
export async function settle(ms = 30) {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  await act(() => waitFor(hasHeading, { timeout: 4000 }))
}

export async function openScreen(route: string, query = 'clean=1') {
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?${query}`)
  const view = render(() => <App />)
  await settle()
  return view
}

/** Same app, same answers: a prototype jump passes the section guard the way the prototype nav does. */
export async function jump(route: string, query = 'clean=1') {
  window.history.pushState({ usr: { prototypeJump: true }, key: `${route}-jump`, idx: 1 }, '', `#/${route}?${query}`)
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()
}
