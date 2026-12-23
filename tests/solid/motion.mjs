// Motion of the diagrams: a chosen block lifts and opens, pucks travel its links, Play walks every rank and ends, and
// none of it with reduced motion. node build.mjs && node motion.mjs [out folder for pictures]
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire(process.env.LOCALAPPDATA + '/hairline-look/')('playwright-core')
const out = process.argv[2] || 'shots/motion'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const fail = []
const ok = (c, m) => { if (!c) fail.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m) }
const pucks = (page) => page.evaluate(() => document.querySelectorAll('[data-part=puck]').length)
const kinds = ['flow', 'tree', 'layers', 'bars', 'timeline', 'flow40', 'one']
for (const calm of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 700 }, reducedMotion: calm ? 'reduce' : 'no-preference' })
  const page = await ctx.newPage(), errs = []
  page.on('pageerror', (e) => errs.push(String(e)))
  for (const k of kinds) {
    await page.goto(pathToFileURL(resolve('test.html')).href + '?s=' + k); await page.waitForTimeout(400)
    const at = await page.evaluate(() => { const t = window.__d.targets()[Math.min(1, window.__d.targets().length - 1)], h = document.getElementById('h').getBoundingClientRect(), n = h.width / window.__d.scene().w; return [h.left + t.x * n, h.top + t.y * n] })
    const pose = () => page.evaluate(() => window.__d.scene().nodes.map((n) => [n.cur.x, n.cur.y, n.cur.z, n.cur.tilt].map((v) => v.toFixed(2)).join()).join('|'))
    const rest = await pose()
    await page.mouse.click(...at); await page.waitForTimeout(900)
    ok(await pose() !== rest, `${k}${calm ? ' calm' : ''}: pressing a part moves it`)
    let n = 0; for (let i = 0; i < 12; i++) { n = Math.max(n, await pucks(page)); await page.waitForTimeout(140) }
    const links = ['flow', 'tree', 'timeline', 'flow40'].includes(k)
    ok(calm || !links ? n === 0 : n > 0, `${k}${calm ? ' calm' : ''}: ${n} pucks on its links`)
    const faults = await page.evaluate(() => { const a = window.__d.scene().audit(); return a.overlaps.filter((o) => !/puck/.test(JSON.stringify(o))).length })
    ok(faults === 0, `${k}: nothing passes through anything while open (${faults})`)
    if (!calm) await page.screenshot({ path: `${out}/${k}-open.png` })
    await page.evaluate(() => window.__d.select(null)); await page.waitForTimeout(calm ? 100 : 1200)
    ok(await pose() === rest, `${k}: it goes back when let go`)
    await page.evaluate(() => { window.__d.controls.play(true) }); await page.waitForTimeout(700)
    const playing = await page.evaluate(() => window.__d.controls.state().play)
    ok(playing === !calm, `${k}${calm ? ' calm: Play stays off' : ': Play runs'}`)
    if (calm) continue
    for (let i = 0; i < 3; i++) { await page.screenshot({ path: `${out}/${k}-play${i}.png` }); await page.waitForTimeout(900) }
    const st0 = await page.evaluate(() => { const s = window.__d.scene(); s.msMax = 0; s.msSum = 0; s.frames = 0 })
    await page.waitForFunction(() => !window.__d.controls.state().play, null, { timeout: 90000 }).catch(() => {})
    ok(!(await page.evaluate(() => window.__d.controls.state().play)), `${k}: Play ends by itself`)
    await page.waitForTimeout(900)
    ok(await pose() === rest && await pucks(page) === 0, `${k}: everything is back in place after Play`)
    const st = await page.evaluate(() => window.__d.stats()); console.log(`     ${k}: ${st.solids} solids, avg ${st.avg.toFixed(1)} ms, worst ${st.ms.toFixed(1)} ms`)
  }
  ok(!errs.length, 'no page errors ' + errs.join(' | '))
  await ctx.close()
}
await b.close(); process.exit(fail.length ? 1 : 0)
