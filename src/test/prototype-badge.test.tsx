import { act, fireEvent, render } from './solid'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { PrototypeBadge } from '../devtools/PrototypeBadge'
import source from '../devtools/PrototypeBadge.tsx?raw'

vi.mock('../devtools/rive', () => ({
  Fit: { Contain: 'contain' },
  Layout: class {},
  useRive: () => ({ RiveComponent: () => null, rive: null }),
}))

const FRAME = 16

function mount() {
  const observer = new MutationObserver(() => {})
  const utils = render(() => (
    <div class="prototype-bar">
      <PrototypeBadge />
    </div>
  ))
  const button = utils.container.querySelector<HTMLButtonElement>('.prototype-badge-button')!
  const motion = utils.container.querySelector<HTMLElement>('.prototype-badge-drag')!
  observer.observe(button.closest('.prototype-badge')!, { attributes: true, attributeFilter: ['class'] })
  return { ...utils, button, motion, commits: () => observer.takeRecords().length }
}

const translate = (element: HTMLElement) => {
  const match = /translate3d\((-?[\d.e-]+)px, (-?[\d.e-]+)px/.exec(element.style.transform)
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 }
}

const pointer = (x: number, y: number) => ({ pointerId: 1, button: 0, clientX: x, clientY: y })

it('shows the mascot once per tab, even after navigating back or reloading', () => {
  sessionStorage.clear()
  const open = (query: string) => {
    history.replaceState(null, '', `#/02-0-start?${query}`)
    return render(() => <App />)
  }
  const clean = open('clean=1')
  expect(document.querySelector('.prototype-badge')).toBeNull()
  clean.unmount()

  const app = open('v=default')
  expect(document.querySelector('.prototype-badge')).toBeInTheDocument()
  for (const direction of ['next', 'prev']) {
    act(() => {
      fireEvent.click(document.querySelector(`.prototype-${direction}`)!)
    })
    expect(document.querySelector('.prototype-bar')).toBeInTheDocument()
    expect(document.querySelector('.prototype-badge')).toBeNull()
  }
  app.unmount()

  const reloaded = open('v=default')
  expect(document.querySelector('.prototype-bar')).toBeInTheDocument()
  expect(document.querySelector('.prototype-badge')).toBeNull()
  reloaded.unmount()
  sessionStorage.clear()
})

describe('PrototypeBadge', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout'],
    })
    document.documentElement.style.setProperty('--motion-state', '240ms')
    document.documentElement.style.setProperty('--motion-exit', '150ms')
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
    HTMLElement.prototype.hasPointerCapture = () => false
  })

  afterEach(() => {
    vi.useRealTimers()
    document.documentElement.style.removeProperty('--motion-state')
    document.documentElement.style.removeProperty('--motion-exit')
  })

  it('commits at most 6 badge class changes across a 1s drag and return', () => {
    const { button, motion, commits } = mount()
    const mounted = commits()
    fireEvent.pointerDown(button, pointer(0, 0))
    // One second of pointer moves at 60fps, out and back to the nav.
    for (let step = 1; step <= 60; step += 1) {
      const distance = step <= 30 ? step * 8 : (60 - step) * 8
      act(() => {
        fireEvent.pointerMove(button, pointer(distance, -distance / 2))
        vi.advanceTimersByTime(FRAME)
      })
    }
    expect(motion.style.transform).not.toBe('')
    act(() => {
      fireEvent.pointerUp(button, pointer(0, 0))
    })
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(motion.style.transform).toBe('')
    expect(button.closest('.prototype-badge')).not.toHaveClass('is-returning')
    expect(commits() - mounted).toBeLessThanOrEqual(6)
  })

  it('a grab mid-return starts from the current pose with no snap', () => {
    const { button, motion } = mount()
    fireEvent.pointerDown(button, pointer(0, 0))
    act(() => {
      fireEvent.pointerMove(button, pointer(20, 0))
    })
    act(() => {
      fireEvent.pointerMove(button, pointer(220, -120))
    })
    // Release over the nav's margin so the badge returns instead of falling.
    act(() => {
      fireEvent.pointerUp(button, pointer(5, 5))
    })
    act(() => {
      vi.advanceTimersByTime(80)
    })
    expect(button.closest('.prototype-badge')).toHaveClass('is-returning')
    const before = translate(motion)
    expect(Math.abs(before.x)).toBeGreaterThan(10)

    act(() => {
      fireEvent.pointerDown(button, pointer(400, 300))
    })
    act(() => {
      vi.advanceTimersByTime(100)
    })
    const grabbed = translate(motion)
    expect(Math.abs(grabbed.x - before.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(grabbed.y - before.y)).toBeLessThanOrEqual(2)
    expect(button.closest('.prototype-badge')).toHaveClass('is-dragging')

    act(() => {
      fireEvent.pointerMove(button, pointer(401, 300))
    })
    const moved = translate(motion)
    expect(Math.abs(moved.x - (before.x + 1))).toBeLessThanOrEqual(2)
    expect(Math.abs(moved.y - before.y)).toBeLessThanOrEqual(2)
  })

  it('keeps raw durations, curves and a second reduced-motion gate out of the source', () => {
    expect(source).not.toMatch(/cubic-bezier\(/)
    expect(source).not.toMatch(/duration:\s*\d/)
    expect(source).not.toMatch(/prefers-reduced-motion|prefersReducedMotion|matchMedia/)
    expect(source).toMatch(/from '\.\.\/shell\/motion'/)
  })
})
