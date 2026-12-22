import { chromium, devices } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = __dirname
const BASE = process.env.SHOWCASE_URL || 'http://127.0.0.1:4173/'
const MEDIA =
  process.env.MEDIA_DIR ||
  'C:\\Users\\USER\\AppData\\Local\\Cursor\\AgentStores\\cursor_agent_stores\\bc-58782698-8282-449b-9f75-e3a3286a129c\\files\\media'

fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(MEDIA, { recursive: true })

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`)
  await page.screenshot({ path: file, fullPage: name.includes('full') })
  const dest = path.join(MEDIA, `lagrange-${name}.png`)
  fs.copyFileSync(file, dest)
  return dest
}

async function runDesktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', (e) => check('pageerror', false, e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') check('console-error', false, msg.text())
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForSelector('.hero h1')
  await shot(page, '01-hero')

  // Hero
  const brand = await page.locator('.brand').innerText()
  check('hero brand', /Computational physics/i.test(brand) && /Lagrange/i.test(brand), brand)
  const h1 = await page.locator('.hero h1').innerText()
  check('hero headline', h1.includes('L2 leaves') && h1.includes('L4 stays'), h1)
  check('hero Play orbits CTA', await page.getByRole('button', { name: 'Play orbits' }).count() >= 1)
  check(
    'hero GitHub CTA',
    await page.getByRole('link', { name: /GitHub/i }).first().getAttribute('href'),
  )
  check('no Report PDF button', (await page.getByRole('link', { name: /Report/i }).count()) === 0)
  check('framed hero visual', await page.locator('.hero-visual .orbit-concept').count() === 1)

  // Wait for data load
  await page.waitForSelector('#demo', { timeout: 15000 })
  check('demo section present after load', true)

  // Play orbits scrolls + plays
  await page.getByRole('button', { name: 'Play orbits' }).first().click()
  await page.waitForTimeout(600)
  const demoTop = await page.evaluate(() => {
    const el = document.getElementById('demo')
    const r = el.getBoundingClientRect()
    return { top: r.top, playing: document.querySelector('.scrubber-play')?.textContent?.includes('Pause') }
  })
  check('Play orbits scrolls to demo', demoTop.top < 200, `top=${demoTop.top}`)
  check('Play orbits starts playback', demoTop.playing === true, String(demoTop.playing))
  const scrubberVisible = await page.evaluate(() => {
    const el = document.querySelector('.scrubber')
    if (!el) return false
    const r = el.getBoundingClientRect()
    return r.top >= 0 && r.bottom <= window.innerHeight + 40
  })
  check('scrubber in viewport after Play', scrubberVisible)
  await shot(page, '02-demo-playing')

  // Pause
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.waitForTimeout(200)
  check('pause works', (await page.getByRole('button', { name: 'Play' }).count()) >= 1)

  // Click framed visual also plays
  await page.locator('.hero-visual').click()
  await page.waitForTimeout(500)
  const playingAgain = await page.evaluate(() =>
    document.querySelector('.scrubber-play')?.textContent?.includes('Pause'),
  )
  check('hero visual click starts demo', playingAgain === true)
  await page.getByRole('button', { name: 'Pause' }).click()

  // Case toggles
  for (const label of ['L2', 'L4', 'L2 + kick', 'L4 + kick']) {
    await page.getByRole('tab', { name: label, exact: true }).click()
    await page.waitForTimeout(150)
    const selected = await page.getByRole('tab', { name: label, exact: true }).getAttribute('aria-selected')
    const maxDev = await page.locator('.demo-readouts strong').first().innerText()
    check(`case toggle ${label}`, selected === 'true', `maxDev=${maxDev}`)
  }
  await page.getByRole('tab', { name: 'L2', exact: true }).click()
  await shot(page, '03-cases')

  // Scrubber
  const range = page.locator('.scrubber-range')
  await range.fill('10')
  await page.waitForTimeout(200)
  const tText = await page.locator('.demo-readouts').innerText()
  check('scrubber updates time readout', /10\.00/.test(tText) || /9\.9|10\./.test(tText), tText.replace(/\s+/g, ' '))
  const trailLen = await page.evaluate(() => document.querySelector('.orbit-trail')?.getAttribute('d')?.length || 0)
  check('orbit trail path present', trailLen > 20, `d.length=${trailLen}`)
  const liveT = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.orbit-plot-label'))
      .map((el) => el.textContent || '')
      .join(' | '),
  )
  check('live plot time label', /t\s*=/.test(liveT), liveT)

  // How it works
  await page.locator('#how-h').scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  check('how it works heading', await page.getByRole('heading', { name: /How it works/i }).count() === 1)
  check('three how beats', (await page.locator('.how-beat').count()) === 3)
  await shot(page, '04-how')

  // Results gallery enlarge
  await page.locator('#results-h').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  check('results heading', await page.getByRole('heading', { name: /Results/i }).count() === 1)
  check('four gallery figures', (await page.locator('.gallery-item').count()) === 4)
  await page.locator('.gallery-frame').first().click()
  await page.waitForSelector('.lightbox')
  check('gallery lightbox opens', await page.locator('.lightbox img').count() === 1)
  await shot(page, '05-lightbox')
  // Click backdrop corner (not the panel) to dismiss
  await page.locator('.lightbox').click({ position: { x: 8, y: 8 } })
  await page.waitForTimeout(250)
  check('lightbox closes on backdrop click', (await page.locator('.lightbox').count()) === 0)

  await page.locator('.gallery-frame').nth(1).click()
  await page.waitForSelector('.lightbox')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  check('lightbox closes on Escape', (await page.locator('.lightbox').count()) === 0)

  // Footer
  await page.locator('.site-footer').scrollIntoViewIfNeeded()
  const footer = await page.locator('.site-footer').innerText()
  check('footer name', /Vraj Patel/.test(footer))
  check(
    'footer portfolio',
    (await page.locator('.footer-link[href*="vraj-patel.vercel.app"]').count()) === 1,
  )
  check(
    'footer GitHub profile',
    (await page.locator('.footer-links a[href="https://github.com/Vraj-M-Patel"]').count()) === 1,
  )
  check(
    'footer email',
    (await page.locator('.footer-link[href="mailto:vrajpatel6808@gmail.com"]').count()) === 1,
  )
  check('footer colophon', /circular restricted three-body/i.test(footer))
  await shot(page, '06-footer-full')

  await page.close()
}

async function runMobile(browser) {
  const iPhone = devices['iPhone 12']
  const context = await browser.newContext({ ...iPhone })
  const page = await context.newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForSelector('.hero h1')
  await page.waitForSelector('#demo', { timeout: 15000 })

  const heroStyle = await page.evaluate(() => {
    const hero = document.querySelector('.hero')
    const cs = getComputedStyle(hero)
    return { columns: cs.gridTemplateColumns, width: hero.getBoundingClientRect().width }
  })
  check(
    'mobile hero stacks (single column)',
    !heroStyle.columns.includes('1.05fr') && heroStyle.width < 500,
    JSON.stringify(heroStyle),
  )

  const scrubber = await page.evaluate(() => {
    const el = document.querySelector('.scrubber')
    const cs = getComputedStyle(el)
    return cs.gridTemplateColumns
  })
  check('mobile scrubber stacks', scrubber.split(' ').length === 1 || scrubber.includes('1fr'), scrubber)

  await shot(page, '07-mobile')
  await context.close()
}

async function runReducedMotion(browser) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForSelector('.hero h1')
  const anim = await page.evaluate(() => {
    const ring = document.querySelector('.orbit-concept-ring')
    const hero = document.querySelector('.hero')
    const csRing = ring ? getComputedStyle(ring).animationName : null
    const csHero = getComputedStyle(hero).animationName
    return { ring: csRing, hero: csHero }
  })
  check(
    'prefers-reduced-motion disables hero/orbit animations',
    anim.hero === 'none' && (anim.ring === 'none' || anim.ring === null),
    JSON.stringify(anim),
  )
  await shot(page, '08-reduced-motion')
  await context.close()
}

const browser = await chromium.launch({ headless: true })
try {
  await runDesktop(browser)
  await runMobile(browser)
  await runReducedMotion(browser)
} finally {
  await browser.close()
}

const failed = results.filter((r) => !r.ok)
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ results, failed }, null, 2))
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
if (failed.length) {
  console.error('Failures:')
  for (const f of failed) console.error(` - ${f.name}: ${f.detail}`)
  process.exit(1)
}
