import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
if (!process.env.BASELINE) throw new Error('Set BASELINE to the separate pre-migration build directory. See README.md.')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const stats = {}
const servers = []
try {
  for (const [name, root, port] of [
    ['baseline', process.env.BASELINE, 4723],
    ['solid', '.', 4724],
  ]) {
    const server = await preview({ root, configFile: false, preview: { host: '0.0.0.0', port, strictPort: true } })
    servers.push(server)
    const html = readFileSync(root + '/dist/index.html', 'utf8')
    const scripts = [...html.matchAll(/"(\/assets\/[^"]+\.js)"/g)].map((m) => readFileSync(root + '/dist' + m[1]))
    stats[name] = { initialJavaScriptGzipBytes: scripts.reduce((a, b) => a + gzipSync(b).length, 0), fcp: [] }
  }
  for (let i = 0; i < 10; i++) {
    for (const [name, port] of i % 2
      ? [
          ['baseline', 4723],
          ['solid', 4724],
        ]
      : [
          ['solid', 4724],
          ['baseline', 4723],
        ]) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      await page.route('https://**/*', (r) => r.abort())
      await page.goto('http://127.0.0.1:' + port + '/#/02-0-start?clean=1')
      await page.waitForSelector('h1')
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length)
      stats[name].fcp.push(
        await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0].startTime),
      )
      if (i === 0) await page.screenshot({ path: '/tmp/ao-start-' + name + '.png' })
      await page.close()
    }
  }
  for (const stat of Object.values(stats)) {
    const samples = stat.fcp.toSorted((a, b) => a - b)
    stat.medianFcpMs = (samples[4] + samples[5]) / 2
  }
  console.log(stats)
  writeFileSync('validation/benchmark.json', JSON.stringify(stats, null, 2) + '\n')
} finally {
  await browser.close()
  await Promise.all(servers.map((server) => server.close()))
}
