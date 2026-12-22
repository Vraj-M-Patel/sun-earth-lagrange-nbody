import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(__dirname, 'glitch-fixed')
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })

const hero = page.locator('.hero-visual')
await hero.screenshot({ path: path.join(OUT, 'hero-wide.png') })

await page.locator('#demo').scrollIntoViewIfNeeded()
await page.waitForSelector('.orbit-plot')

async function sunCx() {
  if ((await page.locator('.body-sun').count()) === 0) return null
  return page.locator('.body-sun').getAttribute('cx')
}

async function captureCase(label, file) {
  await page.getByRole('tab', { name: label, exact: true }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  console.log('sun count', label, await page.locator('.body-sun').count(), 'plot', await page.locator('.orbit-plot').count())
  const earlySun = await sunCx()
  await page.waitForTimeout(2800)
  const midSun = await sunCx()
  await page.locator('.orbit-plot').screenshot({ path: path.join(OUT, `${file}-mid.png`) })
  await page.waitForTimeout(2800)
  const lateSun = await sunCx()
  await page.locator('.orbit-plot').screenshot({ path: path.join(OUT, `${file}-late.png`) })
  const trail = await page.locator('.orbit-trail').getAttribute('d')
  const probe = await page.locator('.body-probe').evaluate((el) => ({
    cx: el.getAttribute('cx'),
    cy: el.getAttribute('cy'),
  }))
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  return { label, earlySun, midSun, lateSun, trailEnd: trail?.trim().split(' ').at(-1), probe }
}

const report = []
report.push(await captureCase('L2', 'l2'))
report.push(await captureCase('L4', 'l4'))
report.push(await captureCase('L2 + kick', 'l2k'))
report.push(await captureCase('L4 + kick', 'l4k'))

// scrub L2 to the end and confirm the trail meets the probe
await page.getByRole('tab', { name: 'L2', exact: true }).click()
const scrub = page.getByLabel('Orbit time')
await scrub.fill('20')
await page.waitForTimeout(100)
const endTrail = await page.locator('.orbit-trail').getAttribute('d')
const endProbe = await page.locator('.body-probe').evaluate((el) => ({
  cx: Number(el.getAttribute('cx')).toFixed(2),
  cy: Number(el.getAttribute('cy')).toFixed(2),
}))
await page.locator('.orbit-plot').screenshot({ path: path.join(OUT, 'l2-end.png') })

const summary = {
  report,
  endMatches: endTrail?.trim().endsWith(`L${endProbe.cx},${endProbe.cy}`),
  endProbe,
  endTrailTail: endTrail?.trim().split(' ').at(-1),
}
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary, null, 2))
await browser.close()
