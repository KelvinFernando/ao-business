/* ─────────────────────────────────────────────────────────
 * RAIL MOTION STORYBOARD
 * Durations and easings come only from the --motion-* and --ease-* tokens
 * in src/styles/tokens.css. Times below are token names, never literals.
 *
 * Running total (an application section becomes complete)
 *     0              new tick: scale .9 → 1, opacity 0 → 1     feedback · enter
 *     0              old digit rolls out, new digit rolls in   press    · exit / enter
 *
 * Milestone glyph (in-app arrival on a rare success screen)
 *     0              circle: scale .9 → 1, opacity 0 → 1         state    · enter
 *     blip           check stroke draws                          dot      · enter
 *
 * Reduced motion: no translate or scale. Where a fade
 * helps, opacity only over --motion-rm, linear. Every animation in this
 * file goes through play(), which holds the one prefers-reduced-motion gate.
 * The end state is always real DOM and CSS; animations only layer on top.
 * ───────────────────────────────────────────────────────── */

type MotionToken = 'blip' | 'press' | 'feedback' | 'fade' | 'state' | 'dot' | 'travel' | 'page' | 'exit' | 'rm'
type EaseToken = 'enter' | 'move' | 'exit' | 'fade' | 'seam'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const DIGIT_TRAVEL = 6 // px the count digit rolls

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
  const out = play(old, { keyframes: [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${-DIGIT_TRAVEL}px)` }], duration: 'press', easing: 'exit', fill: 'forwards' })
  const remove = () => old.remove()
  if (out) out.finished.then(remove, remove)
  else remove()
  play(digit, { keyframes: [{ opacity: 0, transform: `translateY(${DIGIT_TRAVEL}px)` }, { opacity: 1, transform: 'none' }], duration: 'press', easing: 'enter' })
}

/**
 * Posts newly completed sections (indices in applicationSectionOrder) to the total:
 * tick and digit roll. Works on the open rail and the folded spine alike.
 */
export function postCompletion(sections: number[], previousCount: number) {
  if (!sections.length) return
  const list = firstRendered('.section-rail-list')
  if (list) {
    sections.forEach((index) => tick(list.children[index + 1]?.querySelector('.status-icon')))
    rollDigit(firstRendered('.overview-count .count-roll'), previousCount)
  }
}

/* ── Narrow-viewport fold glide (FLIP) ─────────────────── */

/**
 * On wide viewports the content column holds still (dx ≈ 0) and nothing runs.
 * On narrower viewports where the freed gutter shifts the column, glide it on the GPU
 * (transform only, zero per-frame layout) on the same fold clock as the sidebar seam.
 */
export function glideColumn(element: Element | null | undefined, dx: number, collapsing: boolean): Animation | null {
  if (!element || Math.abs(dx) <= 0.5 || reducedMotion()) return null
  return play(element, {
    keyframes: [{ transform: `translateX(${dx}px)` }, { transform: 'none' }],
    duration: collapsing ? 'fade' : 'state',
    easing: 'seam',
    fill: 'none',
  })
}

/* ── Milestone glyph ───────────────────────────────────── */

/**
 * Confirms a rare success moment: the circle settles in, then its check draws itself.
 * Total blip + dot (60 + 280ms). Under reduced motion the circle fades and the check is shown drawn.
 * Keyframes fill backwards only, so the glyph's resting state is plain CSS if this never runs.
 */
export function celebrate(glyph: Element | null | undefined) {
  if (!glyph) return
  play(glyph, { keyframes: [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], duration: 'state', easing: 'enter' }, 'fade-in')
  if (reducedMotion()) return
  glyph.querySelectorAll<SVGGeometryElement>('svg path, svg polyline').forEach((path) => {
    path.setAttribute('pathLength', '1')
    play(path, { keyframes: [{ strokeDasharray: '1 1', strokeDashoffset: '1' }, { strokeDasharray: '1 1', strokeDashoffset: '0' }], duration: 'dot', easing: 'enter', delay: motionMs('blip') })
  })
}
