// The diagram's real page (its frame and controls) in a headless Chrome: node frame.mjs <kinds> <light|dark> <wide|phone> [steps]
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { drawingPage } from '../../hooks/page.mjs'
import { SOLID } from '../../hooks/artifact.mjs'
const require = createRequire(process.env.LOCALAPPDATA + '/hairline-look/')
const { chromium } = require('playwright-core')
const samples = JSON.parse(readFileSync('samples.json', 'utf8'))
const kinds = (process.argv[2] || 'flow,tree,layers,bars,timeline').split(',')
const modes = (process.argv[3] || 'light,dark').split(',')
const sizes = (process.argv[4] || 'wide,phone').split(',')
const out = process.argv[5] || 'shots/frame'
mkdirSync(out, { recursive: true })
const solid = SOLID.map(f => readFileSync('../../live/window/' + f, 'utf8')).join('\n')
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => require('node:fs').existsSync(p))
const b = await chromium.launch({ executablePath: exe, headless: true })
const report = []
for (const size of sizes) for (const mode of modes) {
  const [w, h] = size === 'wide' ? [1100, 800] : [390, 780]
  const ctx = await b.newContext({ viewport: { width: w, height: h } })
  for (const kind of kinds) {
    const code = '<svg id="flat" width="10" height="10"></svg><script type="application/json" class="sc-solid">' + JSON.stringify(samples[kind]).replace(/</g, '\\u003c') + '</script>'
    const html = drawingPage(code).replace('</body>', () => '<script>' + solid.replace(/<\/script>/g, '<\\/script>') + '</script></body>')
    const file = resolve(out, `page-${kind}-${mode}-${size}.html`)
    writeFileSync(file, html)
    const page = await ctx.newPage()
    const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text()) && errs.push(m.text()))
    await page.emulateMedia({ colorScheme: mode })
    await page.goto(pathToFileURL(file).href)
    await page.evaluate(m => { document.documentElement.dataset.theme = m; const s = document.createElement('style'); s.textContent = 'html{background-color:var(--background-color);background-image:linear-gradient(color-mix(in srgb,var(--text-color) 9%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--text-color) 9%,transparent) 1px,transparent 1px);background-size:24px 24px}'; document.head.append(s) }, mode)
    await page.evaluate(h => postMessage({ solid: true, high: h - 140 }, '*'), h)
    await page.waitForTimeout(900)
    const snap = async name => { await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${kind}-${size}-${mode}-${name}.png` }) }
    const steps = (process.argv[6] || 'rest').split(',')
    for (const st of steps) {
      if (st === 'rest') {} else if (st === 'views') { await page.click('[aria-label=Views]') } else if (st.startsWith('view:')) { await page.click('.sc-chip:text-is("' + st.slice(5) + '")') }
      else if (st === 'more') { await page.click('[aria-label=More]') } else if (st === 'inside') { await page.click('.sc-chip:text-is("Inside lines")') }
      else if (st === 'cut') { await page.click('.sc-chip:text-is("Cut")') } else if (st.startsWith('axis:')) { await page.click('.sc-chip[aria-label="Cut across ' + st.slice(5) + '"]') }
      else if (st.startsWith('at:')) { await page.fill('[aria-label="Where the cut is"]', st.slice(3)) } else if (st === 'flip') { await page.click('.sc-chip:text-is("Flip")') }
      else if (st === 'apart') { await page.click('[aria-label="Take apart"]') } else if (st === 'turn') { await page.click('.sc-chip:text-is("Turn")') }
      else if (st === 'closer') { for (let i = 0; i < 4; i++) await page.click('[aria-label=Closer]') } else if (st === 'home') { await page.click('[aria-label="Whole diagram"]') }
      await snap(st.replace(':', '-'))
    }
    if (errs.length) report.push(`${kind} ${size} ${mode}: ${[...new Set(errs)].join(' | ')}`)
    await page.close()
  }
  await ctx.close()
}
await b.close()
console.log(report.join('\n') || 'no errors')
