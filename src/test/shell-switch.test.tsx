import { act, fireEvent, render, screen } from './solid'
import { afterEach, describe, expect, test, vi } from 'vitest'
import App from '../App'

vi.mock('../devtools/rive', () => ({
  Fit: { Contain: 'contain' },
  Layout: class {},
  useRive: () => ({ RiveComponent: () => null, rive: null }),
}))

/* ao-animation-audit W1: a shell switch must never reuse the column or the sidebar node. A reused node keeps its old
   computed style, so a class flip would tween padding or width on a route change (the 02-0 → 02-1 lurch). */

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })

function openAt(route: string) {
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?v=default`)
  return render(() => <App />)
}

/* Router navigation from outside the app, like a prototype jump or browser history. */
async function navigateTo(route: string) {
  await act(async () => {
    window.history.pushState({ usr: { prototypeJump: true }, key: `${route}-k`, idx: 1 }, '', `#/${route}?v=default`)
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()
}

const main = () => document.getElementById('main-content') as HTMLElement

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

describe('shell switches remount, so no layout transition can fire on arrival', () => {
  test('02-0-start → 02-1-prequal stays centered in pre shell (zero shift) and pre → flow mounts a new column node', async () => {
    const view = openAt('02-0-start')
    await settle()
    const preNode = main().querySelector('.preflow-column')
    expect(preNode).not.toBeNull()

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Start application' }))
    })
    await settle()

    expect(window.location.hash).toContain('02-1-prequal')
    expect(main().querySelector('.preflow-column.w640')).not.toBeNull()
    expect(main().querySelector('aside.sidebar')).toBeNull()

    await navigateTo('01-0-overview')
    const flowNode = main().querySelector('.main-column')
    expect(flowNode).not.toBeNull()
    expect(flowNode).not.toBe(preNode)
    expect(preNode?.isConnected).toBe(false)
    expect(main().hasAttribute('data-folding')).toBe(false)
    view.unmount()
  })

  test('data-folding is set only by the Hide/Show steps press, and clears after the fold', async () => {
    const view = openAt('01-0-overview')
    await settle()
    expect(main().hasAttribute('data-folding')).toBe(false)
    const sidebar = main().querySelector('aside.sidebar') as HTMLElement
    expect(sidebar.classList.contains('collapsed')).toBe(false)

    act(() => {
      fireEvent.click(main().querySelector('.seam-handle') as HTMLElement)
    })
    expect(main().hasAttribute('data-folding')).toBe(true)
    expect(sidebar.classList.contains('collapsed')).toBe(true)
    expect(main().querySelector('aside.sidebar')).toBe(sidebar) // the fold itself keeps the node, so it can tween

    /* The sidebar backdrop's transform transitionend ends the fold. */
    act(() => {
      sidebar.dispatchEvent(Object.assign(new Event('transitionend', { bubbles: true }), { propertyName: 'transform' }))
    })
    expect(main().hasAttribute('data-folding')).toBe(false)

    /* A child's transitionend does not. The fallback timer does. */
    act(() => {
      fireEvent.click(main().querySelector('.seam-handle') as HTMLElement)
    })
    expect(main().hasAttribute('data-folding')).toBe(true)
    const child = sidebar.querySelector('.sidebar-inner') as HTMLElement
    act(() => {
      child.dispatchEvent(Object.assign(new Event('transitionend', { bubbles: true }), { propertyName: 'transform' }))
    })
    expect(main().hasAttribute('data-folding')).toBe(true)
    await settle()
    await settle()
    await settle()
    expect(main().hasAttribute('data-folding')).toBe(false)
    view.unmount()
  })

  test('flow ↔ signer with a stored fold mounts a fresh <aside> and never raises data-folding', async () => {
    localStorage.setItem('dao-nav-collapsed', '1')
    const view = openAt('01-0-overview')
    await settle()
    const flowAside = main().querySelector('aside.sidebar')
    expect(flowAside?.classList.contains('collapsed')).toBe(true)

    await navigateTo('11-4-signer-consent')
    const signerAside = main().querySelector('aside.sidebar')
    expect(signerAside).not.toBeNull()
    expect(signerAside).not.toBe(flowAside)
    expect(signerAside?.classList.contains('collapsed')).toBe(false)
    expect(main().hasAttribute('data-folding')).toBe(false)

    await navigateTo('01-0-overview')
    const backAside = main().querySelector('aside.sidebar')
    expect(backAside).not.toBe(signerAside)
    expect(backAside?.classList.contains('collapsed')).toBe(true)
    expect(main().hasAttribute('data-folding')).toBe(false)
    view.unmount()
  })
})
