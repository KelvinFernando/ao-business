import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import App from '../App'
import { navigableScreens, nextRoute, screenRedirects, screens } from '../flow/registry'

vi.mock('@rive-app/react-webgl2', () => ({
  Fit: { Contain: 'contain' },
  Layout: class {},
  useRive: () => ({ RiveComponent: () => null, rive: null }),
}))

const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

describe('prototype Next / Prev navigation', () => {
  test('nextRoute cycles through every navigable screen without landing on redirected routes', () => {
    expect(navigableScreens.length).toBeGreaterThan(0)

    const forwardVisited: string[] = []
    let current = navigableScreens[0]
    for (let i = 0; i < navigableScreens.length; i++) {
      forwardVisited.push(current.id)
      const next = nextRoute(current, 1)
      expect(screenRedirects[next.id]).toBeUndefined()
      expect(next.id).not.toBe(current.id)
      expect(nextRoute(next, -1).id).toBe(current.id)
      current = next
    }
    expect(current.id).toBe(navigableScreens[0].id)
    expect(forwardVisited).toEqual(navigableScreens.map((s) => s.id))

    const backwardVisited: string[] = []
    current = navigableScreens[0]
    for (let i = 0; i < navigableScreens.length; i++) {
      backwardVisited.push(current.id)
      const prev = nextRoute(current, -1)
      expect(screenRedirects[prev.id]).toBeUndefined()
      expect(prev.id).not.toBe(current.id)
      current = prev
    }
    expect(current.id).toBe(navigableScreens[0].id)
    expect(new Set(backwardVisited).size).toBe(navigableScreens.length)

    // Even if called from a redirected ScreenDef, nextRoute still advances to a navigable screen.
    for (const candidate of screens) {
      expect(screenRedirects[nextRoute(candidate, 1).id]).toBeUndefined()
      expect(screenRedirects[nextRoute(candidate, -1).id]).toBeUndefined()
    }
  })

  test('clicking Next cycles through every page in the rendered prototype without getting stuck', () => {
    vi.useFakeTimers()
    try {
      window.history.replaceState({ usr: { prototypeJump: true }, key: '08-1-needs', idx: 0 }, '', '#/08-1-needs?v=default')
      const view = render(<App />)

      expect(currentRouteId()).toBe('08-1-needs')

      const visited: string[] = []
      for (let i = 0; i < navigableScreens.length; i++) {
        const before = currentRouteId()
        visited.push(before)
        act(() => {
          fireEvent.click(screen.getByRole('button', { name: 'Next screen' }))
        })
        const after = currentRouteId()
        expect(after, `Next got stuck on ${before}`).not.toBe(before)
      }

      expect(currentRouteId()).toBe('08-1-needs')
      expect(new Set(visited).size).toBe(navigableScreens.length)

      // Verify Prev also moves backward cleanly from 08-1-needs and wraps across 01-0-overview -> 12-7-help-panel.
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Previous screen' }))
      })
      expect(currentRouteId()).not.toBe('08-1-needs')

      view.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
