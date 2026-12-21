import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { writeFileSync } from 'node:fs'
if (!process.env.BASELINE) throw new Error('Set BASELINE to the separate pre-migration build directory. See README.md.')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const images = new Map()
const comparisons = []
const routes = [
  '02-0-start',
  '02-1-prequal',
  '02-5-about-you',
  '01-0-overview',
  '04-1-business-details',
  '04-4-industry',
  '05-1-people-exact',
  '06-1-idv-get-ready',
  '09-1-review',
  '11-6-signer-identity',
]
try {
  for (const [name, root] of [
    ['original', process.env.BASELINE],
    ['solid', '.'],
  ]) {
    const server = await preview({
      root,
      configFile: false,
      preview: { host: '0.0.0.0', port: 4731, strictPort: true },
    })
    try {
      for (const [width, height] of [
        [1440, 1000],
        [390, 844],
      ]) {
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
        await page.route('https://**/*', (r) => r.abort())
        const url = 'http://127.0.0.1:4731/#/'
        await page.goto(url + '01-0-overview?v=ready&clean=1')
        await page.waitForTimeout(350)
        for (const r of routes) {
          await page.goto(url + r + '?clean=1')
          await page.waitForTimeout(200)
          await page.locator('h1').first().waitFor()
          const key = r + '-' + width
          const shot = await page.screenshot({ animations: 'disabled' })
          if (name === 'original') {
            images.set(key, shot)
            continue
          }
          const meanRGB = await page.evaluate(
            async ([a, b]) => {
              const decode = async (data) => {
                const image = new Image()
                image.src = 'data:image/png;base64,' + data
                await image.decode()
                const canvas = document.createElement('canvas')
                canvas.width = image.width
                canvas.height = image.height
                const ctx = canvas.getContext('2d')
                ctx.drawImage(image, 0, 0)
                return ctx.getImageData(0, 0, image.width, image.height).data
              }
              const [x, y] = await Promise.all([decode(a), decode(b)])
              let sum = 0
              for (let i = 0; i < x.length; i++) if (i % 4 !== 3) sum += Math.abs(x[i] - y[i])
              return +(sum / (x.length * 0.75)).toFixed(3)
            },
            [images.get(key).toString('base64'), shot.toString('base64')],
          )
          comparisons.push({ screen: r, width, height, meanRGB })
        }
        await page.close()
      }
    } finally {
      await server.close()
    }
  }
  console.table(comparisons)
  writeFileSync('validation/comparison.json', JSON.stringify(comparisons, null, 2) + '\n')
} finally {
  await browser.close()
}
