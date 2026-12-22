import { chromium } from 'playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'glitch-fixed')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await page.locator('#demo').scrollIntoViewIfNeeded()

for (const [label, slug] of [
  ['L4', 'l4'],
  ['L4 + kick', 'l4k'],
]) {
  await page.getByRole('tab', { name: label, exact: true }).click()
  await page.waitForTimeout(200)
  await page.locator('.demo-stage').screenshot({ path: path.join(OUT, `now-${slug}-0.png`) })
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(4000)
  await page.locator('.demo-stage').screenshot({ path: path.join(OUT, `now-${slug}-play.png`) })
  const probe = await page.locator('.body-probe').evaluate((el) => ({
    cx: el.getAttribute('cx'),
    cy: el.getAttribute('cy'),
  }))
  console.log(
    label,
    (await page.locator('.demo-readouts').innerText()).replace(/\n/g, ' | '),
    'probe',
    JSON.stringify(probe),
    'sun',
    await page.locator('.body-sun').count(),
    'earth',
    await page.locator('.body-earth').count(),
  )
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
}

await browser.close()
