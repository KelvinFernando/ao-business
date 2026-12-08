// Motion audit for the Application overview link (Dock + Running total).
//
// Walks one application in a single tab, with the shell mounted the whole time:
//   fresh session → About you (Verify) → kickoff overview
//   → Start business information (plain route change, no motion)
//   → the five section completions (Running total ×5) → Review and sign.
// At each trigger it logs every animation started (WAAPI calls and document.getAnimations()),
// CSS transitions (transitionrun) and CSS animations (animationstart), view-transition calls,
// live-region changes, layout shifts and the rail's final state.
// Then (ao-animation-audit, Dec 2026) it checks that shell switches hold still (S2–S5), that the
// sidebar fold runs on one paired clock and leaves the form edge in place (F1–F4), that reduced
// motion removes all movement but keeps the fades (R3), and two static guards (N4, N6).
//
// Needs a running build of this branch (no server is started here):
//   npm run build && npx vite preview --host 127.0.0.1 --port 4184 --strictPort
//   CHROME_PATH=/path/to/chrome node scripts/motion-audit.mjs [--reduced] [--no-vt] [--record <dir>] [--slow <rate>] [--out <file>]
// Env: BASE_URL (default http://127.0.0.1:4184), CHROME_PATH.
// Exit code 1 if any check in the report fails.

import { chromium } from 'playwright-core'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const option = (name, fallback) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : fallback }
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4184'
const reduced = flag('--reduced')
const noViewTransitions = flag('--no-vt')
const recordDir = option('--record', null)
const slow = Number(option('--slow', '1'))
const out = option('--out', null)
const settle = 900 / Math.min(slow, 1)

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/home/kelvin/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader-webgl'],
})
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1,
  reducedMotion: reduced ? 'reduce' : 'no-preference',
  ...(recordDir ? { recordVideo: { dir: recordDir, size: { width: 1440, height: 900 } } } : {}),
})
await context.addInitScript(({ noViewTransitions }) => {
  if (noViewTransitions) delete Document.prototype.startViewTransition
  const audit = window.__audit = { vt: 0, waapi: [], css: [], anim: [], live: [], shifts: 0, focus: [] }
  if (Document.prototype.startViewTransition) {
    const original = Document.prototype.startViewTransition
    Document.prototype.startViewTransition = function (...rest) { audit.vt += 1; return original.apply(this, rest) }
  }
  const animate = Element.prototype.animate
  const describe = (element) => element.className?.baseVal ?? element.className ?? element.tagName
  Element.prototype.animate = function (keyframes, options) {
    audit.waapi.push({
      target: `${this.tagName.toLowerCase()}.${String(describe(this)).trim().split(/\s+/).join('.')}`,
      pseudo: options?.pseudoElement ?? null,
      properties: [...new Set(keyframes.flatMap((frame) => Object.keys(frame).filter((key) => !['offset', 'easing', 'composite'].includes(key))))],
      keyframes, duration: options?.duration, delay: options?.delay ?? 0, easing: options?.easing,
    })
    return animate.call(this, keyframes, options)
  }
  // CSS transitions and animations. Duration and easing come from the live CSSTransition / CSSAnimation
  // (exact ms, already resolved from the tokens); computed style is the fallback. Pseudo-element animations
  // (the divider's ::before) are only reachable through getAnimations({ subtree: true }).
  const label = (element) => `${element.tagName.toLowerCase()}.${String(describe(element)).trim().split(/\s+/).filter(Boolean).join('.')}`
  const timingOf = (animation) => {
    const timing = animation?.effect?.getTiming?.() ?? {}
    const frames = animation?.effect?.getKeyframes?.() ?? []
    const easing = timing.easing && timing.easing !== 'linear' ? timing.easing : (frames[0]?.easing ?? timing.easing ?? null)
    return { duration: Number(timing.duration) || 0, delay: Number(timing.delay) || 0, easing }
  }
  const listIndex = (list, property) => { const names = list.split(',').map((item) => item.trim()); const at = names.indexOf(property); return at >= 0 ? at : names.indexOf('all') }
  const tagsOf = (element, pseudo) => ({
    sidebar: element.classList?.contains('sidebar') ?? false,
    main: element.classList?.contains('main-column') ?? false,
    content: element.classList?.contains('content-column') ?? false,
    railFold: element.classList?.contains('rail-fold') ?? false,
    divider: (element.classList?.contains('section-rail') ?? false) && pseudo === '::before',
    chevron: !!element.closest?.('.seam-handle-circle') && element.tagName.toLowerCase() === 'svg',
    inSidebar: !!element.closest?.('.sidebar'),
  })
  document.addEventListener('transitionrun', (event) => {
    const element = event.target
    const pseudo = event.pseudoElement || null
    const live = element.getAnimations?.({ subtree: !!pseudo }).find((animation) => animation instanceof CSSTransition && animation.transitionProperty === event.propertyName && (animation.effect?.pseudoElement ?? null) === pseudo)
    let { duration, delay, easing } = timingOf(live)
    if (!live) {
      const style = getComputedStyle(element, pseudo)
      const at = Math.max(0, listIndex(style.transitionProperty, event.propertyName))
      const pick = (list) => { const items = list.split(/,(?![^(]*\))/).map((item) => item.trim()); return items[at % items.length] }
      const seconds = (value) => value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000
      duration = seconds(pick(style.transitionDuration)); delay = seconds(pick(style.transitionDelay)); easing = pick(style.transitionTimingFunction)
    }
    audit.css.push({ kind: 'transition', target: label(element), pseudo, property: event.propertyName, duration, delay, easing, elapsed: event.elapsedTime, time: performance.now(), ...tagsOf(element, pseudo) })
  }, true)
  document.addEventListener('animationstart', (event) => {
    const element = event.target
    const pseudo = event.pseudoElement || null
    const live = element.getAnimations?.({ subtree: !!pseudo }).find((animation) => animation instanceof CSSAnimation && animation.animationName === event.animationName && (animation.effect?.pseudoElement ?? null) === pseudo)
    const properties = [...new Set((live?.effect?.getKeyframes() ?? []).flatMap((frame) => Object.keys(frame).filter((key) => !['offset', 'easing', 'composite', 'computedOffset'].includes(key))))]
    audit.anim.push({ kind: 'animation', target: label(element), pseudo, name: event.animationName, properties, ...timingOf(live), time: performance.now(), ...tagsOf(element, pseudo) })
  }, true)
  new PerformanceObserver((list) => { for (const entry of list.getEntries()) audit.shifts += entry.value }).observe({ type: 'layout-shift', buffered: false })
  document.addEventListener('focusin', (event) => audit.focus.push(event.target.tagName + (event.target.className ? `.${event.target.className}` : '')))
  const watch = () => {
    const live = document.querySelector('[data-rail-live]')
    if (!live) { requestAnimationFrame(watch); return }
    new MutationObserver(() => audit.live.push(live.textContent)).observe(live, { childList: true, characterData: true, subtree: true })
  }
  document.addEventListener('DOMContentLoaded', watch)
}, { noViewTransitions })

const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`) })
if (slow !== 1) {
  const cdp = await context.newCDPSession(page)
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: slow })
}

const results = []
const check = (id, pass, detail = '') => { results.push({ id, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${id}${detail ? ` — ${detail}` : ''}`) }
const reset = () => page.evaluate(() => { const audit = window.__audit; audit.waapi = []; audit.css = []; audit.anim = []; audit.live = []; audit.shifts = 0; audit.focus = [] })
const audit = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__audit)))
const sampleAnimations = () => page.evaluate(() => document.getAnimations().map((animation) => ({
  pseudo: animation.effect?.pseudoElement ?? null,
  target: animation.effect?.target?.className?.baseVal ?? animation.effect?.target?.className ?? null,
  name: animation.animationName ?? null,
  properties: [...new Set((animation.effect?.getKeyframes() ?? []).flatMap((frame) => Object.keys(frame).filter((key) => !['offset', 'easing', 'composite', 'computedOffset'].includes(key))))],
  duration: animation.effect?.getTiming().duration, delay: animation.effect?.getTiming().delay, easing: animation.effect?.getTiming().easing,
})))
const tokens = await (async () => {
  await page.goto(`${BASE}/#/02-0-start?v=default`)
  // The CSS minifier may write 120ms as .12s, so read either unit.
  return page.evaluate(() => Object.fromEntries(['blip', 'press', 'feedback', 'fade', 'state', 'dot', 'travel', 'page', 'exit', 'rm'].map((name) => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(`--motion-${name}`).trim()
    return [name, raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000]
  })))
})()
const go = (route) => page.evaluate((hash) => { location.hash = hash }, `#/${route}`)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const wait = (ms) => page.waitForTimeout(ms)
const railState = () => page.evaluate(() => {
  const link = [...document.querySelectorAll('.overview-home')].find((element) => element.getClientRects().length)
  const rail = [...document.querySelectorAll('.section-rail')].find((element) => element.getClientRects().length)
  return {
    linkText: link?.textContent ?? null,
    countText: (() => { const count = link?.querySelector('.overview-count')?.cloneNode(true); count?.querySelectorAll('.sr-only, .count-digit-old').forEach((node) => node.remove()); return count?.textContent ?? null })(),
    linkOpacity: link ? getComputedStyle(link).opacity : null,
    linkTransform: link ? getComputedStyle(link).transform : null,
    railTransform: rail ? getComputedStyle(rail).transform : null,
    current: link?.getAttribute('aria-current') ?? null,
    dots: document.querySelectorAll('.spine-dot').length,
  }
})
const maxEnd = (animations) => Math.max(0, ...animations.map((animation) => (Number(animation.delay) || 0) + (Number(animation.duration) || 0)))
const motionOnly = (animations) => animations.every((animation) => animation.properties.every((property) => ['opacity', 'transform', 'translate', 'scale'].includes(property)))

const report = { base: BASE, reduced, noViewTransitions, tokens, steps: [] }

// 1. Fresh session, Before you apply: the link is already there, at 0 of 4.
await page.evaluate(() => sessionStorage.clear())
await page.goto(`${BASE}/#/02-0-start?v=default`)
await page.reload()
await click('Start application')
await wait(200)
check('L1-shown-prequal', await page.locator('.overview-home:visible').count() === 1 && (await railState()).countText === '0 of 4 complete', `02-1-prequal: ${(await railState()).countText}`)
// Audit N5 (PREQUAL_START_BLANK): a fresh pre-qualification is blank, so answer the gates before Continue.
for (const name of ['supportedStructure', 'registeredInCanada', 'applicantIsOwnerSigner', 'ownersMax4', 'signersAllOwners', 'ownersAllIndividuals', 'all18', 'allInCanada', 'onBehalf']) {
  await page.locator(`.question-row#${name}`).getByText(name === 'onBehalf' ? 'No' : 'Yes', { exact: true }).click()
}
await click('Continue')
await wait(200)
await click('Continue')
await wait(300)
check('L1-shown-verify', await page.locator('.overview-home:visible').count() === 1, `${page.url().split('#')[1]} has .overview-home`)

// 2. About you completes → kickoff overview. The link was already present, so nothing arrives.
await reset()
await click('Confirm')
await wait(settle)
let state = await audit()
report.steps.push({ step: 'About you complete', waapi: state.waapi, vt: state.vt, live: state.live, shifts: state.shifts, focus: state.focus, rail: await railState() })
check('L2-no-arrival', !state.waapi.some((animation) => animation.target.includes('section-rail') || animation.target.includes('overview-home')), JSON.stringify(state.waapi.map((animation) => animation.target)))
check('L2-rest', (await railState()).linkOpacity === '1' && (await railState()).linkTransform === 'none' && (await railState()).railTransform === 'none', JSON.stringify(await railState()))
check('T4-about-you-silent', state.live.length === 0, `live changes ${state.live.length}`)
// The overview no longer carries the document prep note.
check('D8-no-document-prep', (await page.getByText('You’ll need to grab some documents before you fill out the next section.', { exact: true }).count()) === 0)
check('T2-kickoff-0', (await railState()).countText === '0 of 4 complete', (await railState()).countText)
check('T3-name-0', await page.getByRole('button', { name: 'Application overview, 0 of 4 sections complete', exact: true }).count() === 1)

// 3. Start on the kickoff: a plain route change. No view transition and no rail motion.
await reset()
await click('Start business details')
await wait(settle)
state = await audit()
report.steps.push({ step: 'Start', waapi: state.waapi, vt: state.vt, live: state.live, focus: state.focus, rail: await railState() })
check('S1-start-no-motion', state.vt === 0 && state.waapi.length === 0 && page.url().includes('04-1-business-details'), `vt ${state.vt}, waapi ${state.waapi.length}, url ${page.url().split('#')[1]}`)
check('D9-start-rest', (await railState()).current === null && (await railState()).linkOpacity === '1', JSON.stringify(await railState()))

// 4. The four completions, in rail order (merge flow: Package is out of the main flow).
const completions = [
  { label: 'Enter your business details', route: '04-5-documents', prepare: () => page.evaluate(() => window.dispatchEvent(new CustomEvent('dco-upload', { detail: 'success' }))), button: 'Finish business details' },
  { label: 'Pick owners and signers', route: '05-3-signing', button: 'Finish Owners and signers' },
  { label: 'Verify your ID', route: '06-4-idv-verified', button: 'Continue' },
  { label: 'Make declarations', route: '07-1-tax-residency', button: 'Finish Taxes and declarations' },
]
for (const [index, completion] of completions.entries()) {
  await go(`${completion.route}?v=default`)
  await wait(300)
  await completion.prepare?.()
  await wait(200)
  await reset()
  await click(completion.button)
  const sample = await (await wait(120), sampleAnimations())
  await wait(settle)
  state = await audit()
  const rail = await railState()
  const n = index + 1
  report.steps.push({ step: `complete ${completion.label}`, waapi: state.waapi, sampled: sample, live: state.live, shifts: state.shifts, focus: state.focus, rail })
  check(`T2-count-${n}`, rail.countText === `${n} of 4 complete`, rail.countText)
  check(`T4-live-${n}`, state.live.length === 1 && state.live[0] === `${completion.label} is complete. ${n} of 4 sections complete.`, JSON.stringify(state.live))
  check(`T6-dot-gone-${n}`, rail.dots === 0)
  if (!reduced) {
    const dot = state.waapi.filter((animation) => animation.target.includes('spine-dot'))
    const roll = state.waapi.filter((animation) => animation.target.includes('count-digit'))
    const tick = state.waapi.find((animation) => animation.target.includes('status-icon'))
    check(`T5-no-dot-${n}`, dot.length === 0, dot.map((animation) => `${animation.properties}/${animation.duration}/${animation.delay}`).join(' '))
    check(`T5-roll-${n}`, roll.length === 2 && roll.every((animation) => animation.duration === tokens.press && animation.delay === 0), roll.map((animation) => `${animation.target}/${animation.duration}/${animation.delay}`).join(' '))
    check(`T7-tick-${n}`, tick && tick.duration === tokens.feedback && JSON.stringify(tick.keyframes).includes('scale(0.9)'), JSON.stringify(tick?.keyframes))
  } else {
    check(`R2-no-dot-${n}`, state.waapi.every((animation) => animation.properties.join() === 'opacity' && animation.duration <= tokens.rm), state.waapi.map((animation) => `${animation.target}:${animation.properties}/${animation.duration}`).join(' '))
  }
  check(`M5-cap-${n}`, maxEnd(state.waapi) <= 400 && motionOnly(state.waapi), `longest ${maxEnd(state.waapi)}`)
  check(`D10-focus-${n}`, state.focus.every((target) => target.startsWith('H1') || target.startsWith('BUTTON.btn')), JSON.stringify(state.focus))
}
check('T2-ready-4', (await railState()).countText === '4 of 4 complete', (await railState()).countText)

// 5. Silence: reload, presets, return.
for (const [label, action] of [['reload', () => page.reload()], ['midway', () => go('01-0-overview?v=midway')], ['returning', () => go('01-0-overview?v=returning')], ['back to a section', () => go('04-1-business-details?v=default')]]) {
  await reset()
  await action()
  await wait(settle)
  state = await audit()
  const motion = state.waapi.filter((animation) => !animation.pseudo)
  check(`D4-T6-silent-${label}`, motion.length === 0 && state.live.length === 0 && state.vt === 0, `waapi ${motion.length}, live ${state.live.length}, vt ${state.vt}`)
}

// 6. Folded spine and mobile count (static).
await go('01-0-overview?v=midway')
await wait(300)
await click('Hide steps')
await wait(400)
// Folded, the home tile takes its name from its UI SDK tooltip (aria-labelledby). Midway is 1 of 4 in the merge flow.
const spine = await page.locator('.sidebar.collapsed').getByRole('button', { name: 'Application overview · 1 of 4 complete', exact: true }).count()
check('T9-spine', spine === 1, `folded home tiles named "Application overview · 1 of 4 complete": ${spine}`)
await click('Show steps')
await page.setViewportSize({ width: 390, height: 844 })
await wait(300)
check('T10-mobile', (await page.locator('.mobile-progress-trigger').textContent()).includes('1 of 4 sections complete'), await page.locator('.mobile-progress-trigger').textContent())
await page.setViewportSize({ width: 1440, height: 900 })

// 7. Shell switches hold still (ao-animation-audit W4; CD brief §2A). A route change between shells remounts the
// column, so its left edge never moves and no layout or fold transition runs. The destination column is matched by
// its `screen-<id>` class so frames that still show the old screen are never sampled.
const isLayout = (property) => /^(padding|margin)-|^(width|height|flex-basis)$/.test(property)
const foldOrLayout = (entry) => isLayout(entry.property) || (entry.property === 'opacity' && entry.railFold) || (entry.property === 'transform' && entry.divider) || (entry.property === 'rotate' && entry.chevron)
const describeCss = (entries) => entries.map((entry) => `${entry.target}${entry.pseudo ?? ''}:${entry.property ?? entry.name}/${Math.round(entry.duration)}`).join(' ')
// Runs `trigger` in the page, then samples the destination column's left edge on every frame for `ms`.
const sampleEdge = (destination, trigger, ms = 400) => page.evaluate(({ destination, trigger, ms }) => new Promise((resolve) => {
  const xs = []
  const start = performance.now()
  if (trigger.hash) location.hash = trigger.hash
  else if (trigger.button) [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === trigger.button && button.getClientRects().length)?.click()
  const frame = () => {
    const column = document.querySelector(`.screen-${destination}`)
    if (column) xs.push(column.getBoundingClientRect().left)
    if (performance.now() - start < ms) requestAnimationFrame(frame)
    else resolve(xs)
  }
  requestAnimationFrame(frame)
}), { destination, trigger, ms })
const edgeDrift = (xs) => xs.length ? Math.max(...xs.map((x) => Math.abs(x - xs[xs.length - 1]))) : Infinity
const settleRoute = async (route) => { await go(route); await wait(500) }
const switchStill = async (id, from, to, trigger) => {
  await settleRoute(`${from}?v=default`)
  await reset()
  const xs = await sampleEdge(to, trigger ?? { hash: `#/${to}?v=default` })
  await wait(50)
  const css = (await audit()).css.filter(foldOrLayout)
  const drift = edgeDrift(xs)
  report.steps.push({ step: `${id} ${from} → ${to}`, edge: xs, css })
  return { pass: xs.length > 0 && drift <= 0.5 && css.length === 0 && page.url().includes(to), detail: `${from} → ${to}: ${xs.length} frames, drift ${drift === Infinity ? 'no column' : drift.toFixed(2)}px, fold/layout transitions ${css.length}${css.length ? ` [${describeCss(css)}]` : ''}` }
}

let switched = await switchStill('S2', '02-0-start', '02-1-prequal', { button: 'Start application' })
check('S2-shell-pre-flow-still', switched.pass, switched.detail)

// S3: with a stored fold, flow ↔ signer. The signer shell never folds, so the switch is where a fold could leak.
await page.evaluate(() => localStorage.setItem('dao-nav-collapsed', '1'))
await page.goto(`${BASE}/#/04-1-business-details?v=default`)
await page.reload()
await wait(500)
const s3 = [await switchStill('S3', '04-1-business-details', '11-4-signer-consent'), await switchStill('S3', '11-4-signer-consent', '04-1-business-details')]
check('S3-flow-signer-still', s3.every((result) => result.pass), s3.map((result) => result.detail).join(' | '))
await page.evaluate(() => localStorage.removeItem('dao-nav-collapsed'))
await page.reload()
await wait(500)

const s4 = [await switchStill('S4', '02-1-prequal', '02-0-start'), await switchStill('S4', '04-1-business-details', '12-2-application-saved')]
check('S4-flow-pre-still', s4.every((result) => result.pass), s4.map((result) => result.detail).join(' | '))
switched = await switchStill('S5', '09-6-agreement', '09-4-submitted')
check('S5-flow-status-still', switched.pass, switched.detail)

// 8. Sidebar fold (CD brief §2B). On a w736 flow screen at 1440 the form edge holds still; in normal motion every
// paired part runs on one clock per direction (Hide --motion-fade, Show --motion-state, both --ease-seam).
const easeSeam = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ease-seam').trim())
const normEase = (value) => String(value ?? '').replace(/\s+/g, '').replace(/(^|[(,])0\./g, '$1.')
const sameEase = (a, b) => normEase(a) === normEase(b)
await page.evaluate(() => localStorage.setItem('dao-nav-collapsed', '0'))
await page.goto(`${BASE}/#/04-1-business-details?v=default`)
await page.reload()
await wait(500)
// Clicks the seam handle and samples the form edge, the sidebar width and the fold flag on every frame.
const fold = async (name) => {
  await reset()
  const frames = await page.evaluate(({ name, ms }) => new Promise((resolve) => {
    const samples = []
    const start = performance.now()
    const read = () => {
      const column = document.querySelector('.flow-body .content-column')
      const sidebar = document.querySelector('.flow-body > .sidebar')
      const count = document.querySelector('.sidebar .overview-count')
      samples.push({ t: performance.now() - start, x: column?.getBoundingClientRect().left ?? null, countX: count?.getBoundingClientRect().left ?? null, sidebar: sidebar?.getBoundingClientRect().width ?? null, folding: document.querySelectorAll('[data-folding]').length > 0 })
    }
    read()
    ;[...document.querySelectorAll('.seam-handle')].find((button) => button.getClientRects().length)?.click()
    const frame = () => { read(); if (performance.now() - start < ms) requestAnimationFrame(frame); else resolve(samples) }
    requestAnimationFrame(frame)
  }), { name, ms: 450 })
  const css = (await audit()).css
  const atRest = await page.evaluate(() => ({ folding: document.querySelectorAll('[data-folding]').length, collapsed: !!document.querySelector('.sidebar.collapsed') }))
  report.steps.push({ step: `fold ${name}`, frames, css, atRest })
  return { name, frames, css, atRest }
}
const hide = await fold('Hide steps')
const show = await fold('Show steps')
const folds = [hide, show]
const drift = (frames, key = 'x') => { const xs = frames.map((frame) => frame[key]).filter((x) => x !== null); return xs.length ? Math.max(...xs.map((x) => Math.abs(x - xs[0]))) : Infinity }
const ran = (result, test) => result.css.some((entry) => entry.kind === 'transition' && test(entry))
const sidebarBackdrop = (entry) => entry.sidebar && entry.pseudo === '::before' && entry.property === 'transform'
const seamHandle = (entry) => entry.target.includes('seam-handle') && !entry.chevron && entry.property === 'transform'
const layoutFold = (entry) => (entry.sidebar && (entry.property === 'width' || entry.property === 'flex-basis')) || (entry.main && entry.property === 'padding-left')
const toggled = hide.atRest.collapsed === true && show.atRest.collapsed === false
const driftText = folds.map((result) => `${result.name} ${drift(result.frames).toFixed(2)}px`).join(', ')
const countDriftText = folds.map((result) => `${result.name} ${drift(result.frames, 'countX').toFixed(2)}px`).join(', ')
check('F5-count-still-during-fold', folds.every((result) => drift(result.frames, 'countX') <= 0.5), `overview-count drift ${countDriftText} (limit 0.5px)`)
if (!reduced) {
  const tweened = folds.every((result) => ran(result, sidebarBackdrop) && ran(result, seamHandle))
  const layoutTweens = folds.flatMap((result) => result.css.filter((entry) => entry.kind === 'transition' && layoutFold(entry)))
  check('F1-fold-still-1440', toggled && folds.every((result) => drift(result.frames) <= 0.5) && tweened && layoutTweens.length === 0, `edge drift ${driftText} (limit 0.5px); compositor fold ran: ${tweened}; layout tweens: ${layoutTweens.length}; toggled: ${toggled}`)
  const clock = folds.map((result, index) => {
    const want = index === 0 ? tokens.fade : tokens.state
    const parts = {
      'sidebar backdrop transform': result.css.filter(sidebarBackdrop),
      'seam-handle transform': result.css.filter(seamHandle),
      'divider transform': result.css.filter((entry) => entry.divider && entry.property === 'transform'),
      'chevron rotate': result.css.filter((entry) => entry.chevron && entry.property === 'rotate'),
    }
    const bad = Object.entries(parts).filter(([, entries]) => entries.length === 0 || entries.some((entry) => Math.round(entry.duration) !== want || !sameEase(entry.easing, easeSeam)))
    return { pass: bad.length === 0, detail: `${result.name} want ${want}ms ${easeSeam}: ${Object.entries(parts).map(([part, entries]) => `${part}=${entries.length ? entries.map((entry) => `${Math.round(entry.duration)}ms ${entry.easing}`).join('/') : 'none'}`).join('; ')}` }
  })
  check('F2-paired-clock', clock.every((result) => result.pass), clock.map((result) => result.detail).join(' | '))
} else {
  check('F1-fold-still-1440', toggled && folds.every((result) => drift(result.frames) <= 0.5), `edge drift ${driftText} (limit 0.5px); toggled: ${toggled}`)
  const moved = folds.flatMap((result) => result.css.filter((entry) => entry.kind === 'transition' && (['width', 'flex-basis', 'padding-left', 'rotate', 'transform', 'clip-path'].includes(entry.property)) && entry.duration > 0))
  const labels = folds.flatMap((result) => result.css.filter((entry) => entry.railFold && entry.property === 'opacity'))
  check('F4-rm-snap', moved.length === 0 && labels.length > 0 && labels.every((entry) => entry.duration <= tokens.exit), `movement transitions ${moved.length}${moved.length ? ` [${describeCss(moved)}]` : ''}; label fades ${labels.map((entry) => Math.round(entry.duration)).join('/') || 'none'}ms (≤${tokens.exit})`)
}
check('F3-no-fold-flag-at-rest', folds.every((result) => result.atRest.folding === 0), folds.map((result) => `${result.name}: [data-folding] ×${result.atRest.folding} at 450ms`).join(', '))
await page.evaluate(() => localStorage.removeItem('dao-nav-collapsed'))

// 9. Reduced motion keeps state changes visible but moves nothing (CD brief §2C; emil rule 9).
if (reduced) {
  const movement = (property) => /^(transform|translate|scale|rotate|width|height)$|^padding-/.test(property)
  const walk = []
  const step = async (name, action, overlay = false) => {
    await reset()
    let error = null
    try { await action() } catch (caught) { error = caught.message.split('\n')[0] }
    await wait(450)
    const state = await audit()
    const entries = [
      ...state.css.map((entry) => ({ ...entry, properties: [entry.property] })),
      ...state.anim,
      ...state.waapi.map((entry) => ({ ...entry, kind: 'waapi', duration: Number(entry.duration) || 0 })),
    ]
    walk.push({ name, overlay, error, entries })
  }
  await go('04-4-industry?v=default')
  await wait(500)
  const help = () => page.getByRole('button', { name: 'Need help with a step?', exact: true }).first().click()
  await step('help open', help, true)
  await step('FAQ disclosure toggle', () => page.locator('.disclosure-trigger:visible').first().click())
  await step('toast', () => page.getByRole('button', { name: 'Request a callback', exact: true }).click(), true)
  await step('help close', () => page.getByRole('button', { name: 'Close help panel', exact: true }).click(), true)
  await wait(4000) // let the toast leave before the next overlay
  const select = page.locator('.employees-card [role="combobox"]:visible, .employees-card button:visible').first()
  await step('select open', () => select.click(), true)
  await step('select close', () => page.keyboard.press('Escape'), true)
  await step('fold hide', () => click('Hide steps'))
  await step('fold show', () => click('Show steps'))
  report.steps.push({ step: 'R3 reduced walk', walk })
  const moved = walk.flatMap((item) => item.entries.filter((entry) => entry.duration > 0 && entry.properties.some(movement)).map((entry) => ({ ...entry, step: item.name })))
  const fades = walk.filter((item) => item.overlay).map((item) => ({ name: item.name, error: item.error, fades: item.entries.filter((entry) => entry.properties.includes('opacity') && entry.duration >= 1).map((entry) => Math.round(entry.duration)) }))
  const errorsInWalk = walk.filter((item) => item.error).map((item) => `${item.name}: ${item.error}`)
  check('R3-reduced-no-movement',
    moved.length === 0 && fades.every((item) => item.fades.length > 0) && errorsInWalk.length === 0,
    `movement ${moved.length}${moved.length ? ` [${moved.map((entry) => `${entry.step}: ${entry.target}${entry.pseudo ?? ''}:${entry.properties.join('+')}/${Math.round(entry.duration)}`).join(' ')}]` : ''}; overlay fades ${fades.map((item) => `${item.name}=${item.fades.join('/') || 'none'}`).join(', ')}${errorsInWalk.length ? `; walk errors ${errorsInWalk.join(' | ')}` : ''}`)
  await page.keyboard.press('Escape')
}

// CD-21: durations and curves live in tokens.css only; every other stylesheet names a --motion-* / --ease-* token.
// A zero duration (the `visibility 0s linear` step) is not a raw duration.
const stylesDir = new URL('../src/styles/', import.meta.url)
const rawMotion = []
const rawCurve = /(?<![\w.-])([0-9]*\.?[0-9]+)(m?s) +(linear|ease(-in-out|-in|-out)?)\b/g
for (const file of (await readdir(stylesDir)).filter((name) => name.endsWith('.css') && name !== 'tokens.css')) {
  (await readFile(new URL(file, stylesDir), 'utf8')).split('\n').forEach((line, index) => {
    const timed = [...line.matchAll(rawCurve)].some((match) => parseFloat(match[1]) > 0)
    if (timed || /: *ease(-out|-in|-in-out)?;|cubic-bezier\(/.test(line)) rawMotion.push(`${file}:${index + 1}`)
  })
}
// TS/TSX: no `cubic-bezier(` literal, and no `duration: <number>` inside an `.animate(` call. Tests are exempt.
const srcDir = new URL('../src/', import.meta.url)
const sourceFiles = (await readdir(srcDir, { recursive: true })).filter((name) => /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) && !name.split(/[\\/]/).includes('test'))
for (const file of sourceFiles) {
  const text = await readFile(new URL(file, srcDir), 'utf8')
  const lineAt = (offset) => text.slice(0, offset).split('\n').length
  for (const match of text.matchAll(/cubic-bezier\(/g)) rawMotion.push(`${file}:${lineAt(match.index)} cubic-bezier`)
  for (const match of text.matchAll(/\.animate\(/g)) {
    let depth = 0
    let end = match.index + match[0].length - 1
    for (; end < text.length; end += 1) { if (text[end] === '(') depth += 1; else if (text[end] === ')' && --depth === 0) break }
    const call = text.slice(match.index, end + 1)
    const literal = /\bduration\s*:\s*[0-9]/.exec(call)
    if (literal) rawMotion.push(`${file}:${lineAt(match.index + literal.index)} animate duration`)
  }
}
check('N4-motion-tokens-only', rawMotion.length === 0, rawMotion.join(', '))

// N6: a selector with `:has(` nested inside `:has(` is invalid, so the browser drops the whole rule (the Dec 2026 fold bug).
const nestedHas = []
for (const file of (await readdir(stylesDir)).filter((name) => name.endsWith('.css'))) {
  const text = (await readFile(new URL(file, stylesDir), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
  const stack = []
  for (let index = 0; index < text.length; index += 1) {
    if (text.startsWith(':has(', index)) {
      if (stack.includes('has')) nestedHas.push(`${file}:${text.slice(0, index).split('\n').length}`)
      stack.push('has')
      index += 4
    } else if (text[index] === '(') stack.push('(')
    else if (text[index] === ')') stack.pop()
    else if (text[index] === '{' || text[index] === '}') stack.length = 0
  }
}
check('N6-no-nested-has', nestedHas.length === 0, nestedHas.join(', '))
check('N3-no-errors', errors.length === 0, errors.join(' | '))
report.results = results
report.errors = errors
if (out) await writeFile(out, JSON.stringify(report, null, 2))
await context.close()
await browser.close()
const failed = results.filter((result) => !result.pass)
console.log(`\nmotion-audit: ${results.length - failed.length}/${results.length} passed${reduced ? ' (reduced motion)' : ''}${noViewTransitions ? ' (no View Transitions API)' : ''}`)
if (recordDir) { await mkdir(recordDir, { recursive: true }); console.log(`recording saved in ${recordDir}`) }
process.exit(failed.length ? 1 : 0)
