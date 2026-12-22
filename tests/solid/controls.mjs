// Controls of the diagram page: spin, reduced motion, keyboard, buttons' pressed state. node controls.mjs (after frame.mjs wrote a page)
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const require = createRequire(process.env.LOCALAPPDATA + '/hairline-look/')
const { chromium } = require('playwright-core')
const exe = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const b = await chromium.launch({ executablePath: exe, headless: true })
const url = pathToFileURL(resolve('shots/frame/page-layers-light-wide.html')).href
const fail = []
const ok = (c, m) => { if (!c) fail.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m) }
for (const calm of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 }, reducedMotion: calm ? 'reduce' : 'no-preference' })
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e)))
  await page.goto(url); await page.evaluate(() => postMessage({ solid: true, high: 600 }, '*')); await page.waitForTimeout(800)
  await page.click('[aria-label=More]')
  const turn = page.locator('.sc-chip:text-is("Turn")')
  if (calm) { ok(await turn.isDisabled(), 'reduced motion: Turn is disabled'); }
  else {
    const az = () => page.evaluate(() => document.querySelector('[data-solid]') && window.__az ? 0 : 0)
    await turn.click(); ok((await turn.getAttribute('aria-pressed')) === 'true', 'Turn is pressed after a click')
    await page.waitForTimeout(700)
    const s1 = await page.evaluate(() => [...document.querySelectorAll('[data-part] path.sil')].map(p => p.getAttribute('d')).join('|')); await page.waitForTimeout(900)
    const s2 = await page.evaluate(() => [...document.querySelectorAll('[data-part] path.sil')].map(p => p.getAttribute('d')).join('|'))
    ok(s1 !== s2, 'the drawing turns while Turn is on')
    await page.mouse.move(500, 250); await page.mouse.down(); await page.mouse.up()
    ok((await turn.getAttribute('aria-pressed')) === 'false', 'taking hold stops the turn')
    await page.waitForTimeout(1800)
    const t1 = await page.evaluate(() => [...document.querySelectorAll('[data-part] path.sil')].map(p => p.getAttribute('d')).join('|')); await page.waitForTimeout(700)
    const t2 = await page.evaluate(() => [...document.querySelectorAll('[data-part] path.sil')].map(p => p.getAttribute('d')).join('|'))
    ok(t1 === t2, 'it stays still after that')
    // keyboard: Tab to a tool button and press Enter
    await page.focus('[aria-label=Views]'); await page.keyboard.press('Enter')
    ok(await page.locator('.sc-chip:text-is("Top")').isVisible(), 'Views opens from the keyboard')
    await page.focus('.sc-chip:text-is("Top")'); await page.keyboard.press('Space')
    ok((await page.locator('.sc-chip:text-is("Top")').getAttribute('aria-pressed')) === 'true', 'a view is chosen from the keyboard')
    await page.focus('[aria-label="Take apart"]'); await page.keyboard.press('Enter')
    ok((await page.locator('[aria-label="Take apart"]').getAttribute('aria-pressed')) === 'true', 'Take apart shows it is on')
    await page.keyboard.press('Enter')
    ok((await page.locator('[aria-label="Take apart"]').getAttribute('aria-pressed')) === 'false', 'and off again with a second press')
  }
  ok(errs.length === 0, 'no page errors ' + errs.join('|'))
  await ctx.close()
}
await b.close(); process.exit(fail.length ? 1 : 0)
