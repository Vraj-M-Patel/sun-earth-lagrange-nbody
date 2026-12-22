import { chromium } from 'playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'glitch-fixed')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await page.locator('#demo').scrollIntoViewIfNeeded()

async function shot(name) {
  await page.locator('.demo-stage').screenshot({ path: path.join(OUT, `${name}.png`) })
}

async function sun() {
  return page.locator('.body-sun').getAttribute('cx')
}

// L2 camera should ease: sun x changes gradually, not in one jump
await page.getByRole('tab', { name: 'L2', exact: true }).click()
await page.getByRole('button', { name: 'Play', exact: true }).click()
const sunSamples = []
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(700)
  sunSamples.push(Number(await sun()))
}
await shot('fixed-l2-late')
await page.getByRole('button', { name: 'Pause', exact: true }).click()
const jumps = sunSamples.slice(1).map((v, i) => Math.abs(v - sunSamples[i]))
console.log('L2 sun samples', sunSamples.map((v) => v.toFixed(1)).join(', '))
console.log('L2 max sun step px', Math.max(...jumps).toFixed(2))

for (const [label, slug] of [
  ['L4', 'l4'],
  ['L4 + kick', 'l4k'],
]) {
  await page.getByRole('tab', { name: label, exact: true }).click()
  await page.waitForTimeout(250)
  await shot(`fixed-${slug}-0`)
  const start = {
    sun: await page.locator('.body-sun').count(),
    earth: await page.locator('.body-earth').count(),
    inset: await page.locator('.orbit-inset').count(),
  }
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(4200)
  await shot(`fixed-${slug}-play`)
  console.log(
    label,
    JSON.stringify(start),
    'sun after play',
    await page.locator('.body-sun').count(),
    'earth',
    await page.locator('.body-earth').count(),
    (await page.locator('.demo-readouts').innerText()).replace(/\n/g, ' | '),
  )
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
}

await browser.close()
