import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const md = readFileSync(join(here, 'recipes.md'), 'utf8');
const only = process.argv.slice(2).map(Number);
const all = [...md.matchAll(/^## (\d.+)\n[\s\S]*?```(?:html|svg)\n([\s\S]*?)```/gm)].map(m => ({ name: m[1], code: m[2] }));
const kit = md.match(/```css\r?\n([\s\S]*?)```/)[1].trim().split(/\r?\n/);
for (const r of all) for (const line of r.code.split(/\r?\n/)) if (line.startsWith('.sc-') && !kit.includes(line)) console.log(`${r.name}: not the kit's own line: ${line.slice(0, 60)}…`);
const recipes = only.length ? all.filter(r => only.includes(parseInt(r.name))) : all;

const ramps = {
  purple: ['#EEEDFE', '#CECBF6', '#AFA9EC', '#7F77DD', '#534AB7', '#3C3489', '#26215C'],
  teal: ['#E1F5EE', '#9FE1CB', '#5DCAA5', '#1D9E75', '#0F6E56', '#085041', '#04342C'],
  coral: ['#FAECE7', '#F5C4B3', '#F0997B', '#D85A30', '#993C1D', '#712B13', '#4A1B0C'],
  pink: ['#FBEAF0', '#F4C0D1', '#ED93B1', '#D4537E', '#993556', '#72243E', '#4B1528'],
  gray: ['#EFEFEF', '#D1D1D1', '#B3B3B3', '#878787', '#5E5E5E', '#444444', '#2C2C2C'],
  blue: ['#E6F1FB', '#B5D4F4', '#85B7EB', '#378ADD', '#185FA5', '#0C447C', '#042C53'],
  green: ['#EAF3DE', '#C0DD97', '#97C459', '#639922', '#3B6D11', '#27500A', '#173404'],
  amber: ['#FAEEDA', '#FAC775', '#EF9F27', '#BA7517', '#854F0B', '#633806', '#412402'],
  red: ['#FCEBEB', '#F7C1C1', '#F09595', '#E24B4A', '#A32D2D', '#791F1F', '#501313'],
};
const rampCss = Object.entries(ramps).map(([n, r]) =>
  `.c-${n}>rect,.c-${n}>circle,.c-${n}>ellipse,rect.c-${n},circle.c-${n}{fill:${r[0]};stroke:${r[4]}}.c-${n}>.th,.c-${n}>.t{fill:${r[5]}}.c-${n}>.ts{fill:${r[4]}}` +
  `[data-mode=dark] .c-${n}>rect,[data-mode=dark] .c-${n}>circle,[data-mode=dark] rect.c-${n}{fill:${r[5]};stroke:${r[2]}}[data-mode=dark] .c-${n}>.th,[data-mode=dark] .c-${n}>.t{fill:${r[1]}}[data-mode=dark] .c-${n}>.ts{fill:${r[2]}}`).join('');

const light = `--surface-0:#f4f4f2;--surface-1:#fff;--surface-2:#fff;--bg-neutral:rgba(11,11,11,.05);--text-primary:#1a1a1a;--text-secondary:#666;--text-muted:#878787;--border:rgba(11,11,11,.1);--border-strong:rgba(11,11,11,.2);--border-stronger:rgba(11,11,11,.4);--fill-accent:#2477e0;--bg-accent:rgba(37,125,224,.12);--text-accent:#1a5fb4;--bg-success:rgba(10,172,35,.12);--text-success:#0a7a20;--bg-warning:#fcefc7;--text-warning:#8a5d00;--bg-danger:rgba(220,60,61,.12);--text-danger:#c22a2b;`;
const dark = `--surface-0:#0b0b0b;--surface-1:#191919;--surface-2:#1f1f1f;--bg-neutral:rgba(255,255,255,.07);--text-primary:#efefef;--text-secondary:#9c9c9c;--text-muted:#878787;--border:rgba(255,255,255,.1);--border-strong:rgba(255,255,255,.2);--border-stronger:rgba(255,255,255,.4);--fill-accent:#338ced;--bg-accent:rgba(51,140,237,.16);--text-accent:#7bb5f5;--bg-success:rgba(10,172,35,.18);--text-success:#5fd06f;--bg-warning:rgba(242,166,0,.2);--text-warning:#f2c14e;--bg-danger:rgba(236,70,71,.18);--text-danger:#f08080;`;

const head = mode => `<!doctype html><html data-mode="${mode}"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
<style>:root{${light}--radius:8px;--font-sans:system-ui,sans-serif;--font-mono:ui-monospace,monospace}[data-mode=dark]{${dark}}
body{margin:0;padding:12px 16px;background:var(--surface-1);color:var(--text-primary);font:16px/1.7 var(--font-sans)}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
button{font:13px var(--font-sans);color:var(--text-primary);background:transparent;border:0.5px solid var(--border-strong);border-radius:var(--radius);padding:6px 12px;cursor:pointer}
svg text{font-family:var(--font-sans)}.t,.th{font-size:14px;fill:var(--text-primary)}.th{font-weight:500}.ts{font-size:12px;fill:var(--text-secondary)}
input{font:13px var(--font-sans);color:var(--text-primary);background:transparent;border:0.5px solid var(--border-strong);border-radius:var(--radius);height:32px;padding:0 10px;box-sizing:border-box}button:disabled{opacity:.4}
.box{fill:var(--surface-1);stroke:var(--border-strong)}.arr{stroke:var(--text-secondary);stroke-width:1.5;fill:none}.node{cursor:pointer}${rampCss}</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker></defs></svg>
<script>function sendPrompt(t){console.log('sendPrompt',t)}</script>`;

const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const frame = (code, mode) => `<iframe style="width:680px;border:0;display:block" onload="this.style.height=this.contentDocument.documentElement.scrollHeight+'px'" srcdoc="${attr(head(mode) + code + '</body></html>')}"></iframe>`;

const page = `<!doctype html><html><head><meta charset="utf-8"><title>Scaffolding Components recipes</title>
<style>body{margin:0;padding:24px;background:#888;font:14px system-ui}h2{margin:24px 0 8px;font-size:15px;font-weight:500;color:#fff}.pair{display:flex;gap:16px;align-items:flex-start}</style></head><body>
${recipes.map(r => `<h2>${r.name}</h2><div class="pair">${frame(r.code, 'light')}${frame(r.code, 'dark')}</div>`).join('\n')}
</body></html>`;
writeFileSync(join(here, 'check.html'), page);
console.log(`check.html: ${recipes.length} recipes`);
