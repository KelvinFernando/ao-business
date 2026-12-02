/* ─────────────────────────────────────────────────────────
 * RAIL MOTION STORYBOARD
 * Durations and easings come only from the --motion-* and --ease-* tokens
 * in src/styles/tokens.css. Times below are token names, never literals.
 *
 * Running total (an application section becomes complete)
 *     0              new tick: scale .9 → 1, opacity 0 → 1     feedback · enter
 *     0              dot fades in on the tick                  blip   · fade
 *     0              dot travels up to the home icon           dot    · move
 *     state          dot fades out                             blip   · fade
 *     dot            old digit rolls out, new digit rolls in   press  · exit / enter
 *
 * Reduced motion: no translate or scale. Where a fade
 * helps, opacity only over --motion-rm, linear. Every animation in this
 * file goes through play(), which holds the one prefers-reduced-motion gate.
 * The end state is always real DOM and CSS; animations only layer on top.
 * ───────────────────────────────────────────────────────── */

type MotionToken = 'blip' | 'press' | 'feedback' | 'fade' | 'state' | 'dot' | 'travel' | 'page' | 'exit' | 'rm'
type EaseToken = 'enter' | 'move' | 'exit' | 'fade'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const DIGIT_TRAVEL = 6 // px the count digit rolls
const DOT_SIZE = 6 // px, matches .spine-dot

/** The one reduced-motion gate. */
export const reducedMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches

/** Reads a --motion-* token in milliseconds. */
export function motionMs(token: MotionToken): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--motion-${token}`).trim()
  const value = parseFloat(raw)
  if (Number.isNaN(value)) return 0
  return raw.endsWith('ms') ? value : value * 1000
}

/** Reads an --ease-* token. */
export function easeToken(token: EaseToken): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--ease-${token}`).trim() || 'linear'
}

const rendered = (element: Element | null | undefined): element is Element => !!element && element.isConnected && element.getClientRects().length > 0
const firstRendered = <T extends Element>(selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<T>(selector)].find(rendered) ?? null

interface Move {
  keyframes: Keyframe[]
  duration: MotionToken
  easing: EaseToken
  delay?: number
  fill?: FillMode
  pseudoElement?: string
}

type ReducedPlan = 'fade-in' | 'none'

/**
 * Plays `move` with full motion. Under reduced motion it plays the opacity-only
 * fallback (`fade-in`, --motion-rm, linear) or nothing. Skips elements that are
 * not rendered (the hidden copy of the rail in the closed mobile progress, for example).
 */
export function play(element: Element | null | undefined, move: Move | null, reduced: ReducedPlan = 'none'): Animation | null {
  if (!element) return null
  if (!move?.pseudoElement && !rendered(element)) return null
  if (reducedMotion()) {
    if (reduced === 'none') return null
    return element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: motionMs('rm'), easing: easeToken('fade'), fill: 'backwards' })
  }
  if (!move) return null
  return element.animate(move.keyframes, {
    duration: motionMs(move.duration),
    easing: easeToken(move.easing),
    delay: move.delay ?? 0,
    fill: move.fill ?? 'backwards',
    pseudoElement: move.pseudoElement,
  })
}

/* ── Running total ─────────────────────────────────────── */

function tick(icon: Element | null) {
  play(icon, { keyframes: [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], duration: 'feedback', easing: 'enter' })
}

/** A 6px success dot rises from the top edge of `from` to the centre of `to`. */
function spineDot(from: Element | null, to: Element | null) {
  if (reducedMotion() || !rendered(from) || !rendered(to)) return
  const start = from.getBoundingClientRect()
  const end = to.getBoundingClientRect()
  const x = start.left + start.width / 2
  const distance = start.top - (end.top + end.height / 2)
  const dot = document.createElement('span')
  dot.className = 'spine-dot'
  dot.setAttribute('aria-hidden', 'true')
  dot.style.left = `${x - DOT_SIZE / 2}px`
  dot.style.top = `${start.top - DOT_SIZE / 2}px`
  document.body.append(dot)
  play(dot, { keyframes: [{ opacity: 0 }, { opacity: 1 }], duration: 'blip', easing: 'fade', fill: 'forwards' })
  const travel = play(dot, { keyframes: [{ transform: 'translateY(0)' }, { transform: `translateY(${-distance}px)` }], duration: 'dot', easing: 'move', fill: 'forwards' })
  const out = play(dot, { keyframes: [{ opacity: 1 }, { opacity: 0 }], duration: 'blip', easing: 'fade', delay: motionMs('state'), fill: 'forwards' })
  const remove = () => dot.remove()
  Promise.all([travel?.finished, out?.finished]).then(remove, remove)
}

/** Rolls the count digit: the previous digit leaves upward, the new one rises in. */
function rollDigit(box: Element | null, previous: number) {
  const digit = box?.querySelector('.count-digit')
  if (!box || !rendered(digit)) return
  if (reducedMotion()) { play(digit, null, 'fade-in'); return }
  const old = document.createElement('span')
  old.className = 'count-digit count-digit-old'
  old.setAttribute('aria-hidden', 'true')
  old.textContent = String(previous)
  box.append(old)
  const delay = motionMs('dot')
  const out = play(old, { keyframes: [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${-DIGIT_TRAVEL}px)` }], duration: 'press', easing: 'exit', delay, fill: 'forwards' })
  const remove = () => old.remove()
  if (out) out.finished.then(remove, remove)
  else remove()
  play(digit, { keyframes: [{ opacity: 0, transform: `translateY(${DIGIT_TRAVEL}px)` }, { opacity: 1, transform: 'none' }], duration: 'press', easing: 'enter', delay })
}

/**
 * Posts newly completed sections (indices in applicationSectionOrder) to the total:
 * tick, spine dot and digit roll. Works on the open rail and the folded spine alike.
 */
export function postCompletion(sections: number[], previousCount: number) {
  if (!sections.length) return
  const last = sections[sections.length - 1]
  const list = firstRendered('.section-rail-list')
  if (list) {
    sections.forEach((index) => tick(list.children[index + 1]?.querySelector('.status-icon')))
    spineDot(list.children[last + 1]?.querySelector('.status-icon') ?? null, firstRendered('.overview-home-icon'))
    rollDigit(firstRendered('.overview-count .count-roll'), previousCount)
  }
}
