// The page each drawing is kept as. A drawing's own code runs only inside a sealed frame, with no network but the three
// libraries a chat drawing may load from.
import { HAND, ramps } from './hand.mjs'
import { fontLinks, themeCss } from './themes.mjs'

const ICONS = 'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css'
const LIBRARIES = 'https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com'
const CONTROLS =
  'button{font:13px var(--font-sans);color:var(--text-primary);background:transparent;border:.5px solid var(--border-strong);border-radius:var(--radius);padding:6px 12px;cursor:pointer}input,select,textarea{font:13px var(--font-sans)}input[type=text],input[type=search],input[type=number],select{color:var(--text-primary);background:transparent;border:.5px solid var(--border-strong);border-radius:var(--radius);height:32px;padding:0 10px;box-sizing:border-box}'
// Drawings made with the older colour names take the same colours.
const OLDER = `#sc-d{${[['info', 'accent'], ['success', 'success'], ['warning', 'warning'], ['danger', 'danger']].map(([old, now]) => `--color-background-${old}:var(--bg-${now});--color-border-${old}:var(--text-${now});--color-text-${old}:var(--text-${now});`).join('')}--color-background-primary:var(--surface-2);--color-background-secondary:var(--surface-1);--color-background-tertiary:var(--surface-0);--color-border-primary:var(--border-stronger);--color-border-secondary:var(--border-strong);--color-border-tertiary:var(--border);--color-text-primary:var(--text-primary);--color-text-secondary:var(--text-secondary);--color-text-tertiary:var(--text-muted)}`
// A blueprint has square corners: the ones a chat drawing rounds are drawn square here.
const SQUARE = `#sc-d :is(button,input,select,textarea,.sc-btn,.sc-card,.sc-badge,.sc-bar,.sc-bar b,.sc-field input,${[6, 8, 10, 12, 14, 16, 20].map(px => `[style*="border-radius:${px}px"],[style*="border-radius: ${px}px"]`).join()},[style*="border-radius:var("]){border-radius:0!important}#sc-d svg rect{rx:0;ry:0}#sc-d .sc-decide{display:none}`
const FRESH = '@keyframes sc-fresh{from{background:var(--bg-accent);box-shadow:0 0 0 3px var(--bg-accent)}}.sc-fresh{animation:sc-fresh 2.4s ease-out}@media (prefers-reduced-motion:reduce){.sc-fresh{animation:none}}'
const EDITOR = `.sc-note{position:absolute;z-index:3;max-width:320px;padding:6px 10px;border-radius:0;background:var(--bg-warning);color:var(--text-warning);font:500 14px/1.35 var(--font-sans)}
.sc-editing #sc-d *{cursor:move}.sc-editing .sc-note{cursor:move}.sc-editing #sc-d{user-select:none}
.sc-sel{position:absolute;z-index:4;box-sizing:border-box;border:2px solid var(--fill-accent);border-radius:0;pointer-events:none}
.sc-bar2{position:absolute;left:0;top:-36px;display:flex;pointer-events:auto;white-space:nowrap}
.sc-bar2 button{height:30px;margin:0 0 0 -1px;padding:0 10px;border:1px solid var(--fill-accent);border-radius:0;background:var(--surface-1);color:var(--text-accent);font:500 13px/1 var(--font-sans)}.sc-bar2 button:first-child{border-radius:0 0 0 10px}.sc-bar2 button:last-child{border-radius:0}.sc-bar2 button:hover{background:var(--bg-accent)}
.sc-host{position:relative;height:560px}.sc-tools{position:absolute;right:16px;top:12px;z-index:6;display:flex}.sc-tools button{width:32px;height:32px;margin-left:-1px;padding:0;background:var(--surface-1)}.sc-tools button:hover{background:var(--surface-2)}.sc-said{min-height:44px;padding:8px 0;border-top:1px solid var(--border);color:var(--text-secondary);font:14px/1.5 var(--font-sans)}.sc-said b{font-weight:600;color:var(--text-primary)}
.sc-tools button svg{display:block;margin:auto}.sc-tools button[aria-pressed=true],.sc-chip[aria-pressed=true]{background:var(--bg-accent);color:var(--text-accent);border-color:var(--fill-accent)}
.sc-panel{display:flex;flex-direction:column;gap:8px;padding:8px 0;border-top:1px solid var(--border)}.sc-panel[hidden],.sc-panel [hidden]{display:none!important}.sc-more{display:flex;flex-direction:column;gap:8px}
.sc-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.sc-chip{height:30px;padding:0 12px;background:var(--surface-1);font-size:13px}.sc-chip:hover{background:var(--surface-2)}.sc-chip:disabled{opacity:.5;cursor:default}
.sc-cutrow input[type=range],.sc-apartrow input[type=range]{flex:1 1 120px;min-width:96px;max-width:320px;accent-color:var(--fill-accent)}.sc-lab{min-width:44px;color:var(--text-secondary);font:13px var(--font-sans)}
.sc-tools button:focus-visible,.sc-chip:focus-visible,.sc-panel input:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}
.sc-type{position:absolute;z-index:5;box-sizing:border-box;margin:0;padding:4px 6px;border:2px solid var(--fill-accent);border-radius:0;background:var(--surface-1);color:var(--text-primary);resize:none;overflow:hidden;outline:none}`

// Words that are a data point, <span data-point="name">what it was when drawn</span>, show its value of now.
const LIVE = `(function(){var told={};window.scPoints={};var lay=function(first){document.querySelectorAll('#sc-d [data-point]').forEach(function(n){var name=n.getAttribute('data-point');if(!Object.hasOwn(scPoints,name))return;var to=String(scPoints[name]);if(n.textContent===to)return;n.textContent=to;if(first)return;n.classList.remove('sc-fresh');void n.getBoundingClientRect();n.classList.add('sc-fresh')});};addEventListener('message',function(e){if(e.source!==parent||!e.data||!e.data.points)return;var first=!told.yes;told.yes=true;scPoints=e.data.points;lay(first);dispatchEvent(new Event('sc-points'))});lay(true)})()`
/** A copy to keep on its own: the values of now go with it. */
export const withPoints = (html, points) => html.replace('window.scPoints={}', () => `window.scPoints=${inScript(points)}`)

export const escaped = text => String(text).replace(/[&<>"]/g, mark => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[mark] ?? mark)
const inScript = value => JSON.stringify(value).replace(/</g, '\\u003c')

export const drawingPage = (code, edits = {}, chat = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="chat" content="${escaped(chat)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; form-action 'none'; img-src data: blob:; style-src 'unsafe-inline' ${LIBRARIES} https://fonts.googleapis.com; font-src ${LIBRARIES} https://fonts.gstatic.com; script-src 'unsafe-inline' ${LIBRARIES}">
<link rel="stylesheet" href="${ICONS}">${fontLinks}<style>${themeCss()}body{position:relative;margin:0;padding:12px 16px;background:transparent;color:var(--text-primary);font:16px/1.7 var(--font-sans)}h1,h2,h3{font-weight:500}a{color:var(--text-accent)}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}${CONTROLS}svg text{font-family:var(--font-sans)}:where(svg text:not([fill],[fill] *)){fill:var(--text-primary)}.t,.th{font-size:14px;fill:var(--text-primary)}.th{font-weight:500}.ts{font-size:12px;fill:var(--text-secondary)}.box{fill:var(--surface-1);stroke:var(--border-strong)}.arr{stroke:var(--text-secondary);stroke-width:1.5;fill:none}.node{cursor:pointer}${ramps}${OLDER}${SQUARE}${FRESH}${EDITOR}</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker></defs></svg>
<script>window.sendPrompt=function(t){parent.postMessage({say:String(t)},'*')};window.openLink=function(u){parent.postMessage({open:String(u)},'*')}</script>
<div id="sc-d">${code}</div>
<div id="sc-n"></div><script>${LIVE}</script><script type="application/json" id="sc-w">[]</script>
<script type="application/json" id="sc-e">${inScript(edits)}</script>
<script>${HAND}</script></body></html>`

/** A kept drawing with today’s runtime in it, so one made by an earlier version works as the newest do. */
export const freshened = html => html.replace(/<script>(?:var SC_RAMPS|\(function \(\) \{\n  var root = document\.getElementById\('sc-d'\))[\s\S]*<\/script><\/body><\/html>\s*$/, () => `<script>${HAND}</script></body></html>`)

const BLOCK = /(<script type="application\/json" id="sc-e">)([\s\S]*?)(<\/script>)/
const asText = (value, most = 2000) => String(value ?? '').slice(0, most)
const asNumber = value => Math.max(-5000, Math.min(5000, Math.round(Number(value) || 0)))
const asPath = value => (/^(\d+(\.\d+)*)?$/.test(String(value)) ? String(value) : undefined)

/** Only what a change may hold, so nothing else is ever written into a kept drawing. */
export const cleanEdits = raw => {
  const edits = raw && typeof raw === 'object' ? raw : {}
  const list = value => (Array.isArray(value) ? value.slice(0, 1000) : [])
  const pairs = (value, size) =>
    Object.fromEntries(
      Object.entries(value && typeof value === 'object' ? value : {})
        .filter(([path, at]) => asPath(path) !== undefined && Array.isArray(at) && at.length === size)
        .slice(0, 1000)
        .map(([path, at]) => [path, at.map(asNumber)]),
    )

  return {
    words: list(edits.words).filter(one => asPath(one?.p) !== undefined).map(one => ({ p: asPath(one.p), i: Math.max(0, asNumber(one.i)), from: asText(one.from), to: asText(one.to) })),
    notes: list(edits.notes).map(one => ({ x: asNumber(one?.x), y: asNumber(one?.y), t: asText(one?.t) })),
    moves: pairs(edits.moves, 2),
    gone: list(edits.gone).map(asPath).filter(Boolean),
    ends: pairs(edits.ends, 4),
  }
}
export const readEdits = html => {
  try {
    return cleanEdits(JSON.parse(html.match(BLOCK)?.[2] ?? '{}'))
  } catch {
    return cleanEdits({})
  }
}
export const withEdits = (html, edits) => html.replace(BLOCK, (_all, open, _was, close) => open + inScript(cleanEdits(edits)) + close)

// A kept drawing is <time it was made>~<name>.html: the folder itself is the list, so sessions side by side share it.
export const nameOf = title => title.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').slice(0, 70) || 'drawing'
export const shownOf = id => {
  const words = id.slice(id.indexOf('~') + 1).replaceAll('_', ' ')

  return {
    id,
    title: words.charAt(0).toUpperCase() + words.slice(1),
    when: new Date(Number(id.split('~')[0])).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }),
  }
}
