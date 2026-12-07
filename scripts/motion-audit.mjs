// Motion audit for the Application overview link (Dock + Running total).
//
// Walks one application in a single tab, with the shell mounted the whole time:
//   fresh session → About you (Verify) → kickoff overview
//   → Start business information (plain route change, no motion)
//   → the five section completions (Running total ×5) → Review and sign.
// At each trigger it logs every animation started (WAAPI calls and document.getAnimations()),
// view-transition calls, live-region changes, layout shifts and the rail's final state.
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
  const audit = window.__audit = { vt: 0, waapi: [], live: [], shifts: 0, focus: [] }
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
const reset = () => page.evaluate(() => { const audit = window.__audit; audit.waapi = []; audit.live = []; audit.shifts = 0; audit.focus = [] })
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

// CD-21: durations and curves live in tokens.css only; every other stylesheet names a --motion-* / --ease-* token.
const stylesDir = new URL('../src/styles/', import.meta.url)
const rawMotion = []
for (const file of (await readdir(stylesDir)).filter((name) => name.endsWith('.css') && name !== 'tokens.css')) {
  (await readFile(new URL(file, stylesDir), 'utf8')).split('\n').forEach((line, index) => { if (/[0-9.]+m?s +ease\b|: *ease(-out|-in)?;|cubic-bezier\(/.test(line)) rawMotion.push(`${file}:${index + 1}`) })
}
check('N4-motion-tokens-only', rawMotion.length === 0, rawMotion.join(', '))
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
