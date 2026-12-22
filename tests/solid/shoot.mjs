import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const require = createRequire(process.env.LOCALAPPDATA + '/hairline-look/');
const { chromium } = require('playwright-core');
const only = process.argv[2] ? process.argv[2].split(',') : ['flow','tree','layers','bars','timeline','flow40','one','long','bars12','tree40'];
const sizes = { wide: [1200, 700], phone: [390, 700] };
const modes = process.argv[3] ? process.argv[3].split(',') : ['blue', 'dark'];
const sizeOnly = process.argv[4] ? process.argv[4].split(',') : Object.keys(sizes);
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => require('node:fs').existsSync(p));
const b = await chromium.launch({ executablePath: exe, headless: true });
const url = pathToFileURL(resolve('test.html')).href;
const rep = [];
for (const [sz, [w, h]] of Object.entries(sizes)) {
  if (!sizeOnly.includes(sz)) continue;
  for (const v of modes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const errs = []; page.on('console', (m) => m.type() === 'error' && errs.push(m.text())); page.on('pageerror', (e) => errs.push(String(e)));
    for (const s of only) {
      await page.goto(`${url}?s=${s}&v=${v}`); await page.waitForTimeout(500);
      const name = `shots/${s}-${sz}-${v}`;
      const faults = await page.evaluate(() => (window.__d ? [] : ['no diagram']));
      await page.screenshot({ path: name + '-rest.png' });
      if (faults.length) { rep.push(`${s} ${sz} ${v}: ${faults}`); continue; }
      // select the 2nd item, then turn
      const t = await page.evaluate(() => window.__d.targets());
      const hv = await page.evaluate(() => { const hh = document.getElementById('h').getBoundingClientRect(); return [hh.left, hh.top, hh.width / window.__d.scene().w]; });
      const tg = t[Math.min(1, t.length - 1)];
      await page.mouse.click(hv[0] + tg.x * hv[2], hv[1] + tg.y * hv[2]); await page.waitForTimeout(900);
      await page.screenshot({ path: name + '-selected.png' });
      // turn: right drag across with frame stats
      await page.evaluate(() => { const sc = window.__d.scene(); sc.msMax = 0; sc.msSum = 0; sc.frames = 0; });
      const cx = hv[0] + w / 2, cy = hv[1] + 300;
      await page.mouse.move(cx, cy); await page.mouse.down({ button: 'right' });
      for (let i = 0; i < 40; i++) await page.mouse.move(cx - i * 3, cy - i * 0.8);
      await page.mouse.up({ button: 'right' }); await page.waitForTimeout(1200);
      await page.screenshot({ path: name + '-turned.png' });
      const st = await page.evaluate(() => window.__d.stats());
      rep.push(`${s} ${sz} ${v}: solids ${st.solids}, worst ${st.ms.toFixed(1)} ms, avg ${st.avg.toFixed(2)} ms, picks ${await page.evaluate(() => window.__picks.length)}`);
    }
    if (errs.length) rep.push('console errors: ' + [...new Set(errs)].join(' | '));
    await ctx.close();
  }
}
await b.close();
console.log(rep.join('\n'));
