import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
if (!process.env.BASELINE) throw new Error('Set BASELINE to the separate pre-migration build directory. See README.md.')
const routes = [...readFileSync('src/flow/registry.ts', 'utf8').matchAll(/\bs\('([^']+)'/g)].map((m) => m[1])
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const report = {}
const now = new Date()
const errors = []
for (const [name, root] of [
  ['solid', '.'],
  ['baseline', process.env.BASELINE],
]) {
  const server = await preview({ root, configFile: false, preview: { host: '0.0.0.0', port: 4721, strictPort: true } })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.clock.setFixedTime(now)
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}))
  const url = 'http://127.0.0.1:4721/'
  page.on('pageerror', (e) => errors.push(page.url(), e.stack?.slice(0, 420)))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150))
  })
  await page.goto(url + '#/02-0-start?v=default')
  await page.waitForTimeout(350)
  console.log(
    name,
    await page
      .locator('body')
      .innerText()
      .then((t) => t.slice(0, 100)),
  )
  await page.screenshot({ path: '/tmp/ao-' + name + '.png' })
  await page
    .getByText('Start application', { exact: true })
    .click({ timeout: 1200 })
    .catch((e) => console.log(e.message))
  await page.waitForTimeout(250)
  console.log(page.url(), await page.locator('h1').allInnerTexts())
  if (process.env.SHORT) {
    await server.close()
    break
  }
  report[name] = {}
  await page.goto(url + '#/01-0-overview?v=ready')
  await page.waitForTimeout(250)
  for (const r of routes) {
    await page.goto(url + '#/' + r + '?v=default')
    await page.waitForTimeout(150)
    report[name][r] = await page.evaluate(() => [
      location.hash,
      document.querySelector('h1')?.innerText,
      document.querySelector('main')?.innerText,
    ])
  }
  await page.close()
  await server.close()
}
await browser.close()
if (!process.env.SHORT) {
  writeFileSync('/tmp/ao-results.json', JSON.stringify(report))
  const mismatches = routes.filter((r) => JSON.stringify(report.solid[r]) !== JSON.stringify(report.baseline[r]))
  console.log({ routes: routes.length, mismatches, errors })
  if (mismatches.length || errors.length) process.exitCode = 1
}
