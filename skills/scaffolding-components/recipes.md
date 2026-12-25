# Recipes

Eighteen components for `show_widget`. Each is a complete widget: copy it, swap the example words and numbers for the real ones, keep the structure. Colours are the host's CSS variables, so every recipe works in light and dark; shapes, heights, text sizes, weights and states are Scaffolding's own, read from its stylesheets. Where a recipe needs fixed chart colours it sets them in a short `<style>` with a dark override.

## The kit

The pieces every recipe shares, with the app's real measurements. A recipe carries only the lines it uses, word for word; a new widget does the same. `node check.mjs` says when a recipe has drifted from these.

```css
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;height:34px;margin:0;padding:0 12px;border:1px solid color-mix(in srgb,var(--text-accent) 38%,var(--surface-1));border-radius:10px;background:var(--surface-1);color:var(--text-accent);font:500 14px/1 var(--font-sans);white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}.sc-btn i{font-size:1.15em;line-height:1}.sc-btn:hover:not(:disabled){background:color-mix(in srgb,var(--text-accent) 8%,var(--surface-1));border-color:var(--text-accent);transform:translateY(-1px)}.sc-btn:active:not(:disabled){transform:scale(.985)}.sc-btn:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}.sc-btn:disabled{opacity:.5;cursor:not-allowed}
.sc-btn.solid,.sc-btn[aria-pressed=true],.sc-btn[aria-pressed=true]:hover:not(:disabled){background:var(--fill-accent);border-color:var(--fill-accent);color:var(--on-accent,#fff)}.sc-btn.solid:hover:not(:disabled){border-color:var(--fill-accent);background:color-mix(in srgb,var(--fill-accent) 86%,var(--text-primary))}
.sc-btn.xs{height:30px;padding:0 10px;font-size:13px}
.sc-group{display:inline-flex}.sc-group .sc-btn{position:relative;border-radius:0}.sc-group .sc-btn+.sc-btn{margin-left:-1px}.sc-group .sc-btn:first-child{border-radius:10px 0 0 10px}.sc-group .sc-btn:last-child{border-radius:0 10px 10px 0}.sc-group .sc-btn:hover:not(:disabled){transform:none;z-index:1}
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-title{display:flex;align-items:center;gap:8px;margin:0;font-size:16px;font-weight:600;line-height:1.25}.sc-title i{font-size:20px;line-height:1;color:var(--text-accent)}
.sc-line{display:flex;align-items:center;gap:8px;line-height:1.5}.sc-line i{flex:none;font-size:16px;line-height:1}
.sc-bar{--c:var(--text-accent);display:block;height:8px;border-radius:9999px;overflow:hidden;background:color-mix(in srgb,var(--c) 18%,transparent)}.sc-bar b{display:block;height:100%;border-radius:inherit;background:var(--c)}
.sc-field{position:relative;display:flex;align-items:center}.sc-field i{position:absolute;left:11px;font-size:16px;line-height:1;color:var(--text-secondary);pointer-events:none}.sc-field input{box-sizing:border-box;width:100%;height:34px;margin:0;padding:0 12px 0 34px;border:1px solid var(--border-stronger);border-radius:10px;background:var(--surface-1);color:var(--text-primary);font:14px var(--font-sans)}.sc-field input:focus{outline:none;border-color:var(--fill-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--fill-accent) 18%,transparent)}
.sc-table{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums}.sc-table th{padding:8px 12px;border-bottom:1px solid var(--border);background:var(--surface-0);color:var(--text-secondary);font-size:13px;font-weight:500;text-align:left;white-space:nowrap}.sc-table th:first-child{border-top-left-radius:8px}.sc-table th:last-child{border-top-right-radius:8px}.sc-table td{padding:10px 12px;border-bottom:1px solid var(--border);vertical-align:middle}.sc-table tbody tr:last-child td{border-bottom:0}.sc-table tbody tr:hover td{background:var(--bg-accent)}
.sc-btn.danger{border-color:var(--text-danger);background:var(--bg-danger);color:var(--text-danger)}.sc-btn.danger:hover:not(:disabled){border-color:var(--text-danger);background:var(--text-danger);color:var(--surface-1)}
.sc-decide{display:grid;gap:8px;margin-top:16px;padding-top:16px;border-top:1px solid var(--border)}.sc-decide .sc-opts{display:flex;flex-wrap:wrap;gap:8px}.sc-decide .sc-opts .sc-btn{height:auto;min-height:34px;padding:7px 12px;line-height:1.3;white-space:normal;text-align:left}.sc-decide .sc-field{flex:1;min-width:0}.sc-msgs{display:grid;gap:8px}.sc-msgs:empty{display:none}.sc-msgs .sc-line{padding:5px 6px 5px 12px;border:1px solid var(--fill-accent);border-radius:10px;background:var(--bg-accent)}.sc-msgs span{flex:1;min-width:0;overflow-wrap:anywhere}.sc-msgs .sc-btn{width:28px;height:28px;padding:0}
```

- **Button** `sc-btn`: 34px high (`xs` 30px), corner 10px, label 14px at weight 500, centred by flex, never by padding. At rest a quiet outline in the accent ink. `solid` is the filled one: one in a view, for its main action. Buttons side by side that choose between views go in `sc-group`, joined, the chosen one `aria-pressed="true"`.
- **An icon beside words is a `<i class="ti …">`, never a text arrow.** A button that sends a message ends with `<i class="ti ti-arrow-up-right" aria-hidden="true"></i>`; the arrow character sits off the line in most fonts. The same holds for ticks, crosses and arrows in text: put the icon and the words in `sc-line`, which centres them on each other.
- **Badge** `sc-badge`: a tinted pill, 13px at weight 500, with a word always in it. `accent`, `success`, `warning`, `danger`; `solid` for the one that marks the recommended card (`top` seats it on the card's edge); `num` for a count or an amber decision number.
- **States**, icon and word: Done `success` `ti-circle-check`, In progress `accent` `ti-progress`, Waiting `warning` `ti-clock`, Blocked `danger` `ti-alert-triangle`, Not started plain `ti-circle`.
- **Card** `sc-card`: corner 16px, padding 16px, a hairline and no shadow. `pick` is the recommended one. Only what floats (a Genie, a floating button) has a shadow.
- **Text**: 14px for what is read, 13px for what is quiet, 16px at weight 600 for a card's title, 26px at 600 for a figure. Gaps are 4, 8, 12 or 16px.
- **Bar** `sc-bar`: 8px, round ends, its track the same colour thinned. Set `--c`.
- **Field** `sc-field`: 34px, corner 10px, its icon inside.
- **Answer** `sc-decide`: the box that answers a decision, whole, with its script: the choices as buttons that stay pressed, a field that adds as many messages as the reader likes, a red x on each, and one Send my answer that puts it all in the message box. It ends **every** visual that asks for a decision, whatever its recipe: a flow with a fork still to choose, plan cards with an amber number, a board with something waiting on the reader. `data-ask` is the question in words that stand alone, `data-pick` the recommended choice exactly as its button reads, `data-why` the reason in one line (optional). Two decisions in one visual are two boxes. Scaffolding Blueprint reads these and draws its own box, with saving and dictation, under the diagram on its page.
- **Table** `sc-table`: a tinted heading row with 13px muted names, rows of 14px, a wash under the pointer.
- **Credit line**, last in every widget: `<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>`; in a plain SVG, `<a href="https://scaffolding.one" target="_blank"><text class="ts" x="640" y="…" text-anchor="end" style="font-size:11px;fill:var(--text-muted)">Scaffolding Components · <tspan style="fill:var(--text-accent);text-decoration:underline">scaffolding.one</tspan></text></a>` with the viewBox made taller to fit.

Module to load with `read_me` before the first widget of a conversation: `["mockup","diagram","data_viz"]` covers all of them.

---

## 1. Decision card

One decision, its options side by side, the recommended one marked in words and by border, and the answer box: a choice, messages, or both. Use for every choice the reader must make; one per widget, never several decisions at once.

```html
<h2 class="sr-only">Decision 2 of 4, how people pay: three options, pay as you go recommended.</h2>
<style>
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;height:34px;margin:0;padding:0 12px;border:1px solid color-mix(in srgb,var(--text-accent) 38%,var(--surface-1));border-radius:10px;background:var(--surface-1);color:var(--text-accent);font:500 14px/1 var(--font-sans);white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}.sc-btn i{font-size:1.15em;line-height:1}.sc-btn:hover:not(:disabled){background:color-mix(in srgb,var(--text-accent) 8%,var(--surface-1));border-color:var(--text-accent);transform:translateY(-1px)}.sc-btn:active:not(:disabled){transform:scale(.985)}.sc-btn:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}.sc-btn:disabled{opacity:.5;cursor:not-allowed}
.sc-btn.solid,.sc-btn[aria-pressed=true],.sc-btn[aria-pressed=true]:hover:not(:disabled){background:var(--fill-accent);border-color:var(--fill-accent);color:var(--on-accent,#fff)}.sc-btn.solid:hover:not(:disabled){border-color:var(--fill-accent);background:color-mix(in srgb,var(--fill-accent) 86%,var(--text-primary))}
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-title{display:flex;align-items:center;gap:8px;margin:0;font-size:16px;font-weight:600;line-height:1.25}.sc-title i{font-size:20px;line-height:1;color:var(--text-accent)}
.sc-line{display:flex;align-items:center;gap:8px;line-height:1.5}.sc-line i{flex:none;font-size:16px;line-height:1}
.sc-field{position:relative;display:flex;align-items:center}.sc-field i{position:absolute;left:11px;font-size:16px;line-height:1;color:var(--text-secondary);pointer-events:none}.sc-field input{box-sizing:border-box;width:100%;height:34px;margin:0;padding:0 12px 0 34px;border:1px solid var(--border-stronger);border-radius:10px;background:var(--surface-1);color:var(--text-primary);font:14px var(--font-sans)}.sc-field input:focus{outline:none;border-color:var(--fill-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--fill-accent) 18%,transparent)}
.sc-btn.danger{border-color:var(--text-danger);background:var(--bg-danger);color:var(--text-danger)}.sc-btn.danger:hover:not(:disabled){border-color:var(--text-danger);background:var(--text-danger);color:var(--surface-1)}
.sc-decide{display:grid;gap:8px;margin-top:16px;padding-top:16px;border-top:1px solid var(--border)}.sc-decide .sc-opts{display:flex;flex-wrap:wrap;gap:8px}.sc-decide .sc-opts .sc-btn{height:auto;min-height:34px;padding:7px 12px;line-height:1.3;white-space:normal;text-align:left}.sc-decide .sc-field{flex:1;min-width:0}.sc-msgs{display:grid;gap:8px}.sc-msgs:empty{display:none}.sc-msgs .sc-line{padding:5px 6px 5px 12px;border:1px solid var(--fill-accent);border-radius:10px;background:var(--bg-accent)}.sc-msgs span{flex:1;min-width:0;overflow-wrap:anywhere}.sc-msgs .sc-btn{width:28px;height:28px;padding:0}
</style>
<div style="padding:8px 0;font-size:14px">
<div class="sc-line" style="margin-bottom:12px;color:var(--text-secondary)"><span class="sc-badge warning num">2</span>Decision 2 of 4<span aria-hidden="true">·</span><span style="color:var(--text-primary);font-weight:600">How people pay</span></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;padding-top:12px">
<div class="sc-card">
<div class="sc-title"><i class="ti ti-calendar-repeat" aria-hidden="true"></i>Monthly plan</div>
<p style="margin:6px 0 10px;line-height:1.5;color:var(--text-secondary)">One fixed price each month.</p>
<div class="sc-line"><i class="ti ti-check" style="color:var(--text-success)" aria-hidden="true"></i>Steady income</div>
<div class="sc-line"><i class="ti ti-x" style="color:var(--text-danger)" aria-hidden="true"></i>Light users overpay</div>
</div>
<div class="sc-card pick"><span class="sc-badge solid top">Recommended</span>
<div class="sc-title"><i class="ti ti-coins" aria-hidden="true"></i>Pay as you go</div>
<p style="margin:6px 0 10px;line-height:1.5;color:var(--text-secondary)">Top up credit, spend it as you use.</p>
<div class="sc-line"><i class="ti ti-check" style="color:var(--text-success)" aria-hidden="true"></i>Fair for light users</div>
<div class="sc-line"><i class="ti ti-check" style="color:var(--text-success)" aria-hidden="true"></i>Billing already built</div>
</div>
<div class="sc-card">
<div class="sc-title"><i class="ti ti-receipt" aria-hidden="true"></i>Invoice later</div>
<p style="margin:6px 0 10px;line-height:1.5;color:var(--text-secondary)">Use first, pay at month end.</p>
<div class="sc-line"><i class="ti ti-check" style="color:var(--text-success)" aria-hidden="true"></i>No top-up step</div>
<div class="sc-line"><i class="ti ti-x" style="color:var(--text-danger)" aria-hidden="true"></i>Unpaid bills risk</div>
</div>
</div>
<div class="sc-decide" data-ask="How do people pay?" data-pick="Pay as you go">
<div class="sc-opts" role="group" aria-label="Your choice"><button class="sc-btn" aria-pressed="false">Monthly plan</button><button class="sc-btn" aria-pressed="false">Pay as you go</button><button class="sc-btn" aria-pressed="false">Invoice later</button></div>
<div class="sc-msgs"></div>
<div class="sc-line"><div class="sc-field"><i class="ti ti-message" aria-hidden="true"></i><input maxlength="1000" placeholder="Add a message" aria-label="Add a message"></div><button class="sc-btn add" disabled>Add</button></div>
<div style="display:flex;flex-wrap:wrap;gap:8px"><button class="sc-btn solid send" disabled>Send my answer<i class="ti ti-arrow-up-right" aria-hidden="true"></i></button><button class="sc-btn" onclick="sendPrompt('Talk me through the three ways to pay')">Talk it through<i class="ti ti-arrow-up-right" aria-hidden="true"></i></button></div>
</div>
<script>
for(const d of document.querySelectorAll('.sc-decide')){const said=[],q=s=>d.querySelector(s),box=q('input'),opts=[...d.querySelectorAll('[aria-pressed]')],on=o=>o.getAttribute('aria-pressed')==='true';
const draw=()=>{q('.sc-msgs').replaceChildren(...said.map((text,i)=>{const row=document.createElement('div'),words=document.createElement('span'),x=document.createElement('button');row.className='sc-line';words.textContent=text;x.className='sc-btn danger';x.innerHTML='<i class="ti ti-x" aria-hidden="true"></i>';x.setAttribute('aria-label','Delete the message: '+text);x.onclick=()=>{said.splice(i,1);draw()};row.append(words,x);return row}));q('.add').disabled=!box.value.trim();q('.send').disabled=!opts.some(on)&&!said.length&&!box.value.trim()};
const add=()=>{const text=box.value.trim();if(text)said.push(text);box.value='';draw()};
for(const o of opts)o.onclick=()=>{const now=!on(o);for(const each of opts)each.setAttribute('aria-pressed',each===o&&now);draw()};
box.oninput=draw;box.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};q('.add').onclick=()=>{add();box.focus()};
q('.send').onclick=()=>{add();const pick=opts.find(on);sendPrompt([d.dataset.ask,pick&&'My choice: '+pick.textContent.trim(),...said.map(text=>'- '+text)].filter(Boolean).join('\n'))}}
</script>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 2. Plan or tier cards

Options of the same kind side by side, the same parts in the same order in each, so the eye compares across. Amber numbers tie a line to an open decision.

```html
<h2 class="sr-only">Three plans: free with limits, pay as you go (start here), and Plus later. Amber numbers mark open decisions.</h2>
<style>
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-title{display:flex;align-items:center;gap:8px;margin:0;font-size:16px;font-weight:600;line-height:1.25}.sc-title i{font-size:20px;line-height:1;color:var(--text-accent)}
.sc-line{display:flex;align-items:center;gap:8px;line-height:1.5}.sc-line i{flex:none;font-size:16px;line-height:1}
</style>
<div style="padding:8px 0;font-size:14px">
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;padding-top:12px">
<div class="sc-card">
<div class="sc-title"><i class="ti ti-gift" aria-hidden="true"></i>Free</div>
<div style="margin-top:10px;font-size:26px;font-weight:600;line-height:1.15">£0</div>
<div style="margin:2px 0 12px;font-size:13px;color:var(--text-secondary)">with limits</div>
<div style="display:grid;gap:8px;border-top:1px solid var(--border);padding-top:12px">
<div class="sc-line">One project</div>
<div class="sc-line">Limited exports<span class="sc-badge warning num">1</span></div>
<div class="sc-line">Community help</div>
</div>
</div>
<div class="sc-card pick"><span class="sc-badge solid top">Start here</span>
<div class="sc-title"><i class="ti ti-coins" aria-hidden="true"></i>Pay as you go</div>
<div style="margin-top:10px;font-size:26px;font-weight:600;line-height:1.15">From £5</div>
<div style="margin:2px 0 12px;font-size:13px;color:var(--text-secondary)">top up credit</div>
<div style="display:grid;gap:8px;border-top:1px solid var(--border);padding-top:12px">
<div class="sc-line">Unlimited projects</div>
<div class="sc-line">Exports by the page<span class="sc-badge warning num">2</span></div>
<div class="sc-line">Storage by size<span class="sc-badge warning num">3</span></div>
</div>
</div>
<div class="sc-card"><span class="sc-badge top" style="background:var(--surface-2);border:1px solid var(--border-strong)">Later</span>
<div class="sc-title"><i class="ti ti-star" aria-hidden="true"></i>Plus</div>
<div style="margin-top:10px;font-size:26px;font-weight:600;line-height:1.15">£12</div>
<div style="margin:2px 0 12px;font-size:13px;color:var(--text-secondary)">a month</div>
<div style="display:grid;gap:8px;border-top:1px solid var(--border);padding-top:12px">
<div class="sc-line">All of pay as you go</div>
<div class="sc-line">Monthly credit<span class="sc-badge warning num">4</span></div>
<div class="sc-line">Priority help</div>
</div>
</div>
</div>
<div class="sc-line" style="margin-top:12px;font-size:13px;color:var(--text-secondary)"><span class="sc-badge warning num">1</span>open decision, taken one at a time</div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 3. Flow or process diagram

Steps in order, left to right, with a verb in every box. A pale fill for ordinary steps, the accent fill for the step that matters, said in the note under it; boxes have no outline and connectors are 2px with a filled head. Three boxes of 160px fit; for four, use 120px boxes with 40px gaps and subtitles of 13 characters or fewer. A loop is said in the note, never drawn as a ring.

```svg
<svg width="100%" viewBox="0 0 680 172" role="img">
<title>How a chat reply is made</title>
<desc>Three steps left to right: sort the request, gather skills, write the reply. It repeats for each message; the gather step is the one being changed.</desc>
<g class="node" tabindex="0" role="button" onclick="sendPrompt('Tell me more about sorting the request')">
<rect x="40" y="40" width="160" height="56" rx="8" style="fill:var(--bg-accent)"/>
<text x="120" y="59" text-anchor="middle" dominant-baseline="central" style="font-size:14px;font-weight:600;fill:var(--text-primary)">1 · Sort</text>
<text x="120" y="78" text-anchor="middle" dominant-baseline="central" style="font-size:13px;fill:var(--text-secondary)">Reads the request</text>
</g>
<path d="M206 68h40" style="stroke:var(--text-accent);stroke-width:2;fill:none"/><path d="M244 62l11 6-11 6z" style="fill:var(--text-accent)"/>
<g class="node" tabindex="0" role="button" onclick="sendPrompt('Tell me more about gathering skills')">
<rect x="260" y="40" width="160" height="56" rx="8" style="fill:var(--fill-accent)"/>
<text x="340" y="59" text-anchor="middle" dominant-baseline="central" style="font-size:14px;font-weight:600;fill:var(--on-accent,#fff)">2 · Gather</text>
<text x="340" y="78" text-anchor="middle" dominant-baseline="central" style="font-size:13px;fill:var(--on-accent,#fff)">Finds the skills</text>
</g>
<path d="M426 68h40" style="stroke:var(--text-accent);stroke-width:2;fill:none"/><path d="M464 62l11 6-11 6z" style="fill:var(--text-accent)"/>
<g class="node" tabindex="0" role="button" onclick="sendPrompt('Tell me more about writing the reply')">
<rect x="480" y="40" width="160" height="56" rx="8" style="fill:var(--bg-accent)"/>
<text x="560" y="59" text-anchor="middle" dominant-baseline="central" style="font-size:14px;font-weight:600;fill:var(--text-primary)">3 · Write</text>
<text x="560" y="78" text-anchor="middle" dominant-baseline="central" style="font-size:13px;fill:var(--text-secondary)">Writes the reply</text>
</g>
<text class="ts" x="340" y="124" text-anchor="middle" dominant-baseline="central">Repeats for each message · the filled step is the one we’re changing</text>
<a href="https://scaffolding.one" target="_blank"><text class="ts" x="640" y="156" text-anchor="end" dominant-baseline="central" style="font-size:11px;fill:var(--text-muted)">Scaffolding Components · <tspan style="fill:var(--text-accent);text-decoration:underline">scaffolding.one</tspan></text></a>
</svg>
```

## 4. Tree

Parts within parts: folders, a system's pieces, a budget broken down. Each row names the part and what it is for; one row may carry a badge for where the change is. Only the levels the point needs.

```html
<h2 class="sr-only">Where the app's code lives: server, web and desktop, with the change in the billing controller.</h2>
<style>
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
</style>
<style>
.vt{padding:8px 0;font-size:14px}
.vt .row{position:relative;display:flex;align-items:center;gap:8px;min-height:30px;padding:0 8px;border-radius:8px}
.vt .row:hover,.vt .row.on{background:var(--bg-accent)}
.vt .row.on{color:var(--text-accent);font-weight:500}
.vt .row>i{font-size:16px;line-height:1;color:var(--text-accent)}
.vt .note{font-weight:400;color:var(--text-secondary)}
.vt .kids{margin-left:16px;padding-left:16px;border-left:1px solid var(--border-strong)}
.vt .kids>.row::before{content:"";position:absolute;left:-16px;top:50%;width:14px;border-top:1px solid var(--border-strong)}
</style>
<div class="vt">
<div class="row"><i class="ti ti-folder" aria-hidden="true"></i><span>app</span><span class="note">the product</span></div>
<div class="kids">
<div class="row"><i class="ti ti-folder" aria-hidden="true"></i><span>server</span><span class="note">the API</span></div>
<div class="kids">
<div class="row on"><i class="ti ti-file-code" aria-hidden="true"></i><span>billing.controller.js</span><span class="note">how people pay</span><span class="sc-badge solid">Changed here</span></div>
<div class="row"><i class="ti ti-folder" aria-hidden="true"></i><span>routes</span><span class="note">the addresses it answers</span></div>
</div>
<div class="row"><i class="ti ti-folder" aria-hidden="true"></i><span>web</span><span class="note">the pages</span></div>
<div class="row"><i class="ti ti-folder" aria-hidden="true"></i><span>desktop</span><span class="note">the window around the web app</span></div>
</div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 5. Bar chart

Amounts compared, largest first, one bar per line on the same scale, the number beside each. One bar in the series colour when it is the point, the rest grey. Width is each value as a share of the largest.

```html
<h2 class="sr-only">Share of running cost: hosting 42%, model calls 31%, storage 14%, email 9%, monitoring 4%.</h2>
<style>.bc{--hi:#257de0;--lo:#d1d1d1}[data-mode="dark"] .bc{--hi:#338ced;--lo:#444444}@media (prefers-color-scheme:dark){:root:not([data-mode]) .bc{--hi:#338ced;--lo:#444444}}</style>
<div class="bc" style="padding:8px 0;font-size:14px">
<div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px">Share of running cost, %</div>
<div style="display:grid;grid-template-columns:130px minmax(0,1fr) 44px;gap:10px 12px;align-items:center">
<span style="color:var(--text-secondary)">Hosting</span><div title="Hosting: 42%" style="height:16px"><div style="width:100%;height:100%;background:var(--hi);border-radius:0 4px 4px 0"></div></div><span style="font-weight:600;font-variant-numeric:tabular-nums">42</span>
<span style="color:var(--text-secondary)">Model calls</span><div title="Model calls: 31%" style="height:16px"><div style="width:74%;height:100%;background:var(--lo);border-radius:0 4px 4px 0"></div></div><span style="font-variant-numeric:tabular-nums">31</span>
<span style="color:var(--text-secondary)">Storage</span><div title="Storage: 14%" style="height:16px"><div style="width:33%;height:100%;background:var(--lo);border-radius:0 4px 4px 0"></div></div><span style="font-variant-numeric:tabular-nums">14</span>
<span style="color:var(--text-secondary)">Email</span><div title="Email: 9%" style="height:16px"><div style="width:21%;height:100%;background:var(--lo);border-radius:0 4px 4px 0"></div></div><span style="font-variant-numeric:tabular-nums">9</span>
<span style="color:var(--text-secondary)">Monitoring</span><div title="Monitoring: 4%" style="height:16px"><div style="width:10%;height:100%;background:var(--lo);border-radius:0 4px 4px 0"></div></div><span style="font-variant-numeric:tabular-nums">4</span>
</div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 6. Line chart

Change over time. Data in `rows` at the top of the script; the drawing, gridlines, end labels and a hover readout are worked out from it. Two series at most here, told apart by colour and dash; never two units in one chart.

```html
<h2 class="sr-only">Sign-ups per week over eight weeks: on the web from 120 to 230, in the desktop app from 20 to 140.</h2>
<style>.lc{--c1:#257de0;--c2:#f47230;--grid:#e7e7e7;--base:#c2c2c2}[data-mode="dark"] .lc{--c1:#338ced;--c2:#e76624;--grid:#303030;--base:#474747}@media (prefers-color-scheme:dark){:root:not([data-mode]) .lc{--c1:#338ced;--c2:#e76624;--grid:#303030;--base:#474747}}</style>
<div class="lc" style="padding:8px 0">
<div style="display:flex;align-items:center;gap:16px;font-size:13px;color:var(--text-secondary);margin-bottom:8px">
<span style="display:flex;align-items:center;gap:6px"><svg width="18" height="4" aria-hidden="true"><line x1="1" y1="2" x2="17" y2="2" stroke-width="2" stroke-linecap="round" style="stroke:var(--c1)"/></svg>Web</span>
<span style="display:flex;align-items:center;gap:6px"><svg width="18" height="4" aria-hidden="true"><line x1="1" y1="2" x2="17" y2="2" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 4" style="stroke:var(--c2)"/></svg>Desktop app</span>
<span id="lc-read" style="margin-left:auto;color:var(--text-primary);font-variant-numeric:tabular-nums">Point at the chart</span>
</div>
<svg id="lc-svg" width="100%" viewBox="0 0 680 240" role="img" aria-label="Sign-ups per week, two lines" style="font-family:var(--font-sans);display:block"></svg>
</div>
<script>
const rows=[{x:'W1',a:120,b:20},{x:'W2',a:135,b:35},{x:'W3',a:150,b:40},{x:'W4',a:148,b:62},{x:'W5',a:170,b:70},{x:'W6',a:190,b:95},{x:'W7',a:205,b:110},{x:'W8',a:230,b:140}];
const series=[{k:'a',name:'Web',c:'--c1',dash:''},{k:'b',name:'Desktop app',c:'--c2',dash:'1 5'}];
const W=680,H=240,L=40,R=140,T=14,B=28,max=250,ticks=[0,100,200];
const X=i=>L+i*(W-L-R)/(rows.length-1),Y=v=>T+(H-T-B)*(1-v/max);
let s='';
ticks.forEach(t=>{s+=`<line x1="${L}" x2="${W-R}" y1="${Y(t)}" y2="${Y(t)}" style="stroke:var(${t?'--grid':'--base'})" stroke-width="1"/><text x="${L-8}" y="${Y(t)}" text-anchor="end" dominant-baseline="central" font-size="11" style="fill:var(--text-secondary)">${t}</text>`});
rows.forEach((r,i)=>{s+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" font-size="11" style="fill:var(--text-secondary)">${r.x}</text>`});
s+=`<line id="lc-x" y1="${T}" y2="${H-B}" x1="-10" x2="-10" stroke-width="1" style="stroke:var(--base)"/>`;
series.forEach(se=>{const pts=rows.map((r,i)=>X(i)+','+Y(r[se.k])).join(' ');const n=rows.length-1,v=rows[n][se.k];
s+=`<polyline points="${pts}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${se.dash}" style="stroke:var(${se.c})"/>`;
s+=`<circle cx="${X(n)}" cy="${Y(v)}" r="4.5" stroke-width="2" style="fill:var(${se.c});stroke:var(--surface-1)"/>`;
s+=`<text x="${X(n)+12}" y="${Y(v)}" dominant-baseline="central" font-size="13" style="fill:var(--text-secondary)"><tspan font-weight="600" style="fill:var(--text-primary)">${v}</tspan> ${se.name}</text>`});
s+=`<rect id="lc-hit" x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}" fill="transparent"/>`;
const svg=document.getElementById('lc-svg');svg.innerHTML=s;
const hit=document.getElementById('lc-hit'),cx=document.getElementById('lc-x'),out=document.getElementById('lc-read');
hit.addEventListener('mousemove',e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());
const i=Math.max(0,Math.min(rows.length-1,Math.round((q.x-L)/((W-L-R)/(rows.length-1)))));cx.setAttribute('x1',X(i));cx.setAttribute('x2',X(i));
out.textContent=rows[i].x+' · '+series.map(se=>se.name+' '+rows[i][se.k]).join(' · ')});
hit.addEventListener('mouseleave',()=>{cx.setAttribute('x1',-10);cx.setAttribute('x2',-10);out.textContent='Point at the chart'});
</script>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 7. Donut

One whole split into a few parts (six at most; fold the rest into Other). Total in the middle, every part named with its value and share in the legend. Data in `parts`.

```html
<h2 class="sr-only">Where a ten pound order goes: product £6.20, delivery £2.30, payment fees 90p, tax 60p.</h2>
<style>.dn{--c1:#257de0;--c2:#f47230;--c3:#00b894;--c4:#f2a600}[data-mode="dark"] .dn{--c1:#338ced;--c2:#e76624;--c3:#00a888;--c4:#d28e05}@media (prefers-color-scheme:dark){:root:not([data-mode]) .dn{--c1:#338ced;--c2:#e76624;--c3:#00a888;--c4:#d28e05}}</style>
<div class="dn" style="display:flex;align-items:center;gap:28px;flex-wrap:wrap;padding:8px 0">
<svg id="dn-svg" width="180" height="180" viewBox="0 0 200 200" role="img" aria-label="Donut of a ten pound order" style="font-family:var(--font-sans)"></svg>
<div id="dn-key" style="flex:1;min-width:200px;font-size:14px"></div>
</div>
<script>
const parts=[{name:'Product',v:6.2},{name:'Delivery',v:2.3},{name:'Payment fees',v:0.9},{name:'Tax',v:0.6}];
const total=parts.reduce((a,p)=>a+p.v,0),C=2*Math.PI*70,fmt=v=>'£'+v.toFixed(2);
let s='',at=0,k='';
parts.forEach((p,i)=>{const len=C*p.v/total;
s+=`<circle cx="100" cy="100" r="70" fill="none" stroke-width="24" stroke-dasharray="${Math.max(len-2,0)} ${C}" stroke-dashoffset="${-at}" transform="rotate(-90 100 100)" style="stroke:var(--c${i+1})"><title>${p.name}: ${fmt(p.v)}</title></circle>`;at+=len;
k+=`<div style="display:grid;grid-template-columns:12px 1fr auto 44px;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)"><span style="width:10px;height:10px;border-radius:2px;background:var(--c${i+1})"></span><span>${p.name}</span><span style="font-weight:600;font-variant-numeric:tabular-nums">${fmt(p.v)}</span><span style="color:var(--text-secondary);text-align:right;font-variant-numeric:tabular-nums">${Math.round(100*p.v/total)}%</span></div>`});
s+=`<text x="100" y="96" text-anchor="middle" font-size="22" font-weight="600" style="fill:var(--text-primary)">${fmt(total).replace('.00','')}</text><text x="100" y="118" text-anchor="middle" font-size="13" style="fill:var(--text-secondary)">per order</text>`;
document.getElementById('dn-svg').innerHTML=s;document.getElementById('dn-key').innerHTML=k;
</script>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 8. Status board

Where each piece of work stands: name, how far along, and its state as an icon and a word. Order by what needs attention first (blocked, waiting, in progress, done) or by plan order when that is the point.

```html
<h2 class="sr-only">Status of five pieces of work: one blocked, one waiting, two in progress, one done.</h2>
<style>
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-bar{--c:var(--text-accent);display:block;height:8px;border-radius:9999px;overflow:hidden;background:color-mix(in srgb,var(--c) 18%,transparent)}.sc-bar b{display:block;height:100%;border-radius:inherit;background:var(--c)}
</style>
<div style="display:grid;grid-template-columns:minmax(0,1fr) 120px 118px;gap:14px 16px;align-items:center;padding:8px 0;font-size:14px;line-height:1.35">
<span>Payment provider key</span><div class="sc-bar" style="--c:var(--text-danger)"><b style="width:0%"></b></div><div style="display:flex"><span class="sc-badge danger"><i class="ti ti-alert-triangle" aria-hidden="true"></i>Blocked</span></div>
<span>Pricing decisions</span><div class="sc-bar" style="--c:var(--text-warning)"><b style="width:60%"></b></div><div style="display:flex"><span class="sc-badge warning"><i class="ti ti-clock" aria-hidden="true"></i>Waiting</span></div>
<span>Windows installer</span><div class="sc-bar" style="--c:var(--text-accent)"><b style="width:70%"></b></div><div style="display:flex"><span class="sc-badge accent"><i class="ti ti-progress" aria-hidden="true"></i>In progress</span></div>
<span>Legal pages</span><div class="sc-bar" style="--c:var(--text-accent)"><b style="width:40%"></b></div><div style="display:flex"><span class="sc-badge accent"><i class="ti ti-progress" aria-hidden="true"></i>In progress</span></div>
<span>Settings page</span><div class="sc-bar" style="--c:var(--text-success)"><b style="width:100%"></b></div><div style="display:flex"><span class="sc-badge success"><i class="ti ti-circle-check" aria-hidden="true"></i>Done</span></div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 9. Before and after

What changes, row by row, with the same rows on both sides. Changed rows say so; unchanged rows step back. For numbers before and after across many items, use a dumbbell chart instead.

```html
<h2 class="sr-only">Before and after the pricing change: free plan, sign-up and starting credit change; support stays.</h2>
<style>
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-line{display:flex;align-items:center;gap:8px;line-height:1.5}.sc-line i{flex:none;font-size:16px;line-height:1}
.sc-table{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums}.sc-table th{padding:8px 12px;border-bottom:1px solid var(--border);background:var(--surface-0);color:var(--text-secondary);font-size:13px;font-weight:500;text-align:left;white-space:nowrap}.sc-table th:first-child{border-top-left-radius:8px}.sc-table th:last-child{border-top-right-radius:8px}.sc-table td{padding:10px 12px;border-bottom:1px solid var(--border);vertical-align:middle}.sc-table tbody tr:last-child td{border-bottom:0}.sc-table tbody tr:hover td{background:var(--bg-accent)}
</style>
<div style="padding:8px 0">
<table class="sc-table">
<thead><tr><th style="width:22%">What</th><th style="width:26%">Before</th><th>After</th></tr></thead>
<tbody>
<tr><td style="color:var(--text-secondary)">Free plan</td><td style="color:var(--text-secondary)">Not offered</td><td><div class="sc-line"><i class="ti ti-arrow-right" style="color:var(--text-accent)" aria-hidden="true"></i><span style="font-weight:600">One project, limited exports</span><span class="sc-badge success">Changed</span></div></td></tr>
<tr><td style="color:var(--text-secondary)">Sign-up</td><td style="color:var(--text-secondary)">Admins only</td><td><div class="sc-line"><i class="ti ti-arrow-right" style="color:var(--text-accent)" aria-hidden="true"></i><span style="font-weight:600">Anyone</span><span class="sc-badge success">Changed</span></div></td></tr>
<tr><td style="color:var(--text-secondary)">Starting credit</td><td style="color:var(--text-secondary)">$25 first week</td><td><div class="sc-line"><i class="ti ti-arrow-right" style="color:var(--text-accent)" aria-hidden="true"></i><span style="font-weight:600">$10</span><span class="sc-badge success">Changed</span></div></td></tr>
<tr><td style="color:var(--text-secondary)">Support</td><td style="color:var(--text-secondary)">By email</td><td><div class="sc-line"><i class="ti ti-equal" style="color:var(--text-muted)" aria-hidden="true"></i><span style="color:var(--text-secondary)">By email</span><span class="sc-badge">Same</span></div></td></tr>
</tbody>
</table>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 10. Timeline

Milestones in order with what is done, where we are now and what comes later. Five fit across; for more, split into two rows or show only the next few.

```html
<h2 class="sr-only">Timeline: plan agreed and beta built, pricing decisions now, mid-release testing in January, release in February.</h2>
<div style="position:relative;padding:.75rem 0 .5rem">
<div style="position:absolute;left:10%;right:10%;top:calc(.75rem + 32px);border-top:1px solid var(--border-strong)"></div>
<div style="display:flex;position:relative">
<div style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px"><span style="font-size:13px;line-height:16px;color:var(--text-secondary);height:16px">15 Dec</span><span style="width:20px;height:20px;border-radius:50%;background:var(--text-success);color:var(--surface-2);display:flex;align-items:center;justify-content:center"><i class="ti ti-check" style="font-size:13px;line-height:1" aria-hidden="true"></i></span><span style="font-size:14px;line-height:1.35;color:var(--text-secondary);padding:0 4px">Plan agreed</span></div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px"><span style="font-size:13px;line-height:16px;color:var(--text-secondary);height:16px">18 Dec</span><span style="width:20px;height:20px;border-radius:50%;background:var(--text-success);color:var(--surface-2);display:flex;align-items:center;justify-content:center"><i class="ti ti-check" style="font-size:13px;line-height:1" aria-hidden="true"></i></span><span style="font-size:14px;line-height:1.35;color:var(--text-secondary);padding:0 4px">Beta built</span></div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px"><span style="font-size:13px;line-height:16px;color:var(--text-accent);font-weight:600;height:16px">Now</span><span style="width:20px;height:20px;border-radius:50%;border:2px solid var(--fill-accent);background:var(--surface-2);box-sizing:border-box;display:flex;align-items:center;justify-content:center"><span style="width:8px;height:8px;border-radius:50%;background:var(--fill-accent)"></span></span><span style="font-size:14px;line-height:1.35;font-weight:600;padding:0 4px">Pricing decisions</span></div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px"><span style="font-size:13px;line-height:16px;color:var(--text-secondary);height:16px">January</span><span style="width:20px;height:20px;display:flex;align-items:center;justify-content:center"><span style="width:14px;height:14px;border-radius:50%;border:1.5px solid var(--border-stronger);background:var(--surface-2);box-sizing:border-box"></span></span><span style="font-size:14px;line-height:1.35;padding:0 4px">Mid-release testing</span></div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px"><span style="font-size:13px;line-height:16px;color:var(--text-secondary);height:16px">February</span><span style="width:20px;height:20px;display:flex;align-items:center;justify-content:center"><span style="width:14px;height:14px;border-radius:50%;border:1.5px solid var(--border-stronger);background:var(--surface-2);box-sizing:border-box"></span></span><span style="font-size:14px;line-height:1.35;padding:0 4px">Release</span></div>
</div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 11. Stat tiles

A few headline numbers, each a label, a value and what changed, said in words with an arrow. Colour the change by good or bad, not by up or down. Two to four tiles.

```html
<h2 class="sr-only">This week: credit left £42.10, down £7.90; 1,284 replies, up 12%; 6.2 hours of model time, up 0.8; 3 errors, down 2.</h2>
<style>
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-line{display:flex;align-items:center;gap:8px;line-height:1.5}.sc-line i{flex:none;font-size:16px;line-height:1}
</style>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;padding:8px 0">
<div class="sc-card"><div style="font-size:13px;color:var(--text-secondary)">Credit left</div><div style="margin:2px 0 6px;font-size:26px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums">£42.10</div><div class="sc-line" style="gap:4px;font-size:13px;line-height:1.3;color:var(--text-secondary)"><i class="ti ti-arrow-down-right" aria-hidden="true"></i>£7.90 spent</div></div>
<div class="sc-card"><div style="font-size:13px;color:var(--text-secondary)">Replies</div><div style="margin:2px 0 6px;font-size:26px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums">1,284</div><div class="sc-line" style="gap:4px;font-size:13px;line-height:1.3;color:var(--text-success)"><i class="ti ti-arrow-up-right" aria-hidden="true"></i>Up 12%</div></div>
<div class="sc-card"><div style="font-size:13px;color:var(--text-secondary)">Model time</div><div style="margin:2px 0 6px;font-size:26px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums">6.2 h</div><div class="sc-line" style="gap:4px;font-size:13px;line-height:1.3;color:var(--text-secondary)"><i class="ti ti-arrow-up-right" aria-hidden="true"></i>Up 0.8 h</div></div>
<div class="sc-card"><div style="font-size:13px;color:var(--text-secondary)">Errors</div><div style="margin:2px 0 6px;font-size:26px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums">3</div><div class="sc-line" style="gap:4px;font-size:13px;line-height:1.3;color:var(--text-success)"><i class="ti ti-arrow-down-right" aria-hidden="true"></i>Down 2, good</div></div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 12. Checklist

Steps with their state: done, waiting (on whom), not started, blocked (why). A count and a thin meter on top say how far along it is.

```html
<h2 class="sr-only">Release checklist: 3 of 6 done, one waiting on you, one blocked, one not started.</h2>
<style>
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-line{display:flex;align-items:center;gap:8px;line-height:1.5}.sc-line i{flex:none;font-size:16px;line-height:1}
.sc-bar{--c:var(--text-accent);display:block;height:8px;border-radius:9999px;overflow:hidden;background:color-mix(in srgb,var(--c) 18%,transparent)}.sc-bar b{display:block;height:100%;border-radius:inherit;background:var(--c)}
</style>
<style>.ck .sc-line>i{font-size:20px}</style>
<div class="ck" style="padding:8px 0;font-size:14px">
<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><span style="font-weight:600">3 of 6 done</span><div class="sc-bar" style="--c:var(--text-success);flex:1"><b style="width:50%"></b></div></div>
<div class="sc-line" style="min-height:40px;border-top:1px solid var(--border)"><i class="ti ti-circle-check" style="color:var(--text-success)" aria-hidden="true"></i><span style="flex:1;color:var(--text-secondary)">Settings page built</span><span class="sc-badge success">Done</span></div>
<div class="sc-line" style="min-height:40px;border-top:1px solid var(--border)"><i class="ti ti-circle-check" style="color:var(--text-success)" aria-hidden="true"></i><span style="flex:1;color:var(--text-secondary)">Legal pages rewritten</span><span class="sc-badge success">Done</span></div>
<div class="sc-line" style="min-height:40px;border-top:1px solid var(--border)"><i class="ti ti-circle-check" style="color:var(--text-success)" aria-hidden="true"></i><span style="flex:1;color:var(--text-secondary)">Staging pushed</span><span class="sc-badge success">Done</span></div>
<div class="sc-line" style="min-height:40px;border-top:1px solid var(--border)"><i class="ti ti-clock" style="color:var(--text-warning)" aria-hidden="true"></i><span style="flex:1">Pick the free plan’s limits</span><span class="sc-badge warning">Waits on you</span></div>
<div class="sc-line" style="min-height:40px;border-top:1px solid var(--border)"><i class="ti ti-alert-triangle" style="color:var(--text-danger)" aria-hidden="true"></i><span style="flex:1">Test payments</span><span class="sc-badge danger">Key refused</span></div>
<div class="sc-line" style="min-height:40px;border-top:1px solid var(--border)"><i class="ti ti-circle" style="color:var(--text-muted)" aria-hidden="true"></i><span style="flex:1">Beta testing</span><span class="sc-badge">Not started</span></div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 13. Who it waits on

Open items sorted by who must act. The reader's column comes first and is marked; its items carry a button that answers them.

```html
<h2 class="sr-only">Open items by who must act: two wait on you, two on Claude, one on others.</h2>
<style>
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;height:34px;margin:0;padding:0 12px;border:1px solid color-mix(in srgb,var(--text-accent) 38%,var(--surface-1));border-radius:10px;background:var(--surface-1);color:var(--text-accent);font:500 14px/1 var(--font-sans);white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}.sc-btn i{font-size:1.15em;line-height:1}.sc-btn:hover:not(:disabled){background:color-mix(in srgb,var(--text-accent) 8%,var(--surface-1));border-color:var(--text-accent);transform:translateY(-1px)}.sc-btn:active:not(:disabled){transform:scale(.985)}.sc-btn:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}.sc-btn:disabled{opacity:.5;cursor:not-allowed}
.sc-btn.xs{height:30px;padding:0 10px;font-size:13px}
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-title{display:flex;align-items:center;gap:8px;margin:0;font-size:16px;font-weight:600;line-height:1.25}.sc-title i{font-size:20px;line-height:1;color:var(--text-accent)}
</style>
<style>
.who{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;padding:8px 0;font-size:14px;line-height:1.35}
.who .col{display:grid;align-content:start;gap:8px;padding:14px}
.who .sc-title{margin-bottom:4px;font-size:14px}.who .sc-title .num{margin-left:auto}
.who .item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:var(--bg-neutral)}
.who .quiet{font-size:13px;color:var(--text-secondary)}
</style>
<div class="who">
<div class="sc-card pick col">
<div class="sc-title"><i class="ti ti-user" aria-hidden="true"></i>Waiting on you<span class="sc-badge accent num">2</span></div>
<div class="item"><div><div>Plan limits</div><div class="quiet">2 days</div></div><button class="sc-btn xs" onclick="sendPrompt('Let us decide the free plan limits')">Answer<i class="ti ti-arrow-up-right" aria-hidden="true"></i></button></div>
<div class="item"><div><div>New key</div><div class="quiet">Today</div></div><button class="sc-btn xs" onclick="sendPrompt('I have the new payment key')">Answer<i class="ti ti-arrow-up-right" aria-hidden="true"></i></button></div>
</div>
<div class="sc-card col">
<div class="sc-title"><i class="ti ti-robot" aria-hidden="true"></i>Waiting on Claude<span class="sc-badge num">2</span></div>
<div class="item"><div><div>Windows installer</div><div class="quiet">In progress</div></div></div>
<div class="item"><div><div>Billing page copy</div><div class="quiet">Next up</div></div></div>
</div>
<div class="sc-card col">
<div class="sc-title"><i class="ti ti-users" aria-hidden="true"></i>Waiting on others<span class="sc-badge num">1</span></div>
<div class="item"><div><div>App store review</div><div class="quiet">Apple, 3 days</div></div></div>
</div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 14. Data table

Many records to look through: search, sort by any column, a page at a time, a bar beside each number and a state as an icon and a word. Data in `rows`, columns in `cols`; everything else is worked out. For a handful of rows, use a status board or before and after instead.

```html
<h2 class="sr-only">Table of twelve open tasks with owner, state and hours, searchable and sortable, five to a page.</h2>
<style>
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;height:34px;margin:0;padding:0 12px;border:1px solid color-mix(in srgb,var(--text-accent) 38%,var(--surface-1));border-radius:10px;background:var(--surface-1);color:var(--text-accent);font:500 14px/1 var(--font-sans);white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}.sc-btn i{font-size:1.15em;line-height:1}.sc-btn:hover:not(:disabled){background:color-mix(in srgb,var(--text-accent) 8%,var(--surface-1));border-color:var(--text-accent);transform:translateY(-1px)}.sc-btn:active:not(:disabled){transform:scale(.985)}.sc-btn:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}.sc-btn:disabled{opacity:.5;cursor:not-allowed}
.sc-group{display:inline-flex}.sc-group .sc-btn{position:relative;border-radius:0}.sc-group .sc-btn+.sc-btn{margin-left:-1px}.sc-group .sc-btn:first-child{border-radius:10px 0 0 10px}.sc-group .sc-btn:last-child{border-radius:0 10px 10px 0}.sc-group .sc-btn:hover:not(:disabled){transform:none;z-index:1}
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-bar{--c:var(--text-accent);display:block;height:8px;border-radius:9999px;overflow:hidden;background:color-mix(in srgb,var(--c) 18%,transparent)}.sc-bar b{display:block;height:100%;border-radius:inherit;background:var(--c)}
.sc-field{position:relative;display:flex;align-items:center}.sc-field i{position:absolute;left:11px;font-size:16px;line-height:1;color:var(--text-secondary);pointer-events:none}.sc-field input{box-sizing:border-box;width:100%;height:34px;margin:0;padding:0 12px 0 34px;border:1px solid var(--border-stronger);border-radius:10px;background:var(--surface-1);color:var(--text-primary);font:14px var(--font-sans)}.sc-field input:focus{outline:none;border-color:var(--fill-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--fill-accent) 18%,transparent)}
.sc-table{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums}.sc-table th{padding:8px 12px;border-bottom:1px solid var(--border);background:var(--surface-0);color:var(--text-secondary);font-size:13px;font-weight:500;text-align:left;white-space:nowrap}.sc-table th:first-child{border-top-left-radius:8px}.sc-table th:last-child{border-top-right-radius:8px}.sc-table td{padding:10px 12px;border-bottom:1px solid var(--border);vertical-align:middle}.sc-table tbody tr:last-child td{border-bottom:0}.sc-table tbody tr:hover td{background:var(--bg-accent)}
</style>
<style>
.dt{padding:8px 0}
.dt .bar{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dt .sc-table{table-layout:fixed;margin:12px 0}
.dt td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dt th button{all:unset;display:inline-flex;align-items:center;gap:4px;cursor:pointer}.dt th button i{font-size:14px;line-height:1}
.dt .quiet{font-size:13px;color:var(--text-secondary)}
</style>
<div class="dt">
<div class="bar"><label class="sc-field" style="flex:1;max-width:280px"><i class="ti ti-search" aria-hidden="true"></i><input id="dt-q" type="search" placeholder="Search tasks or people" aria-label="Search"></label><span id="dt-count" class="quiet"></span></div>
<table class="sc-table"><colgroup><col style="width:34%"><col style="width:18%"><col style="width:24%"><col style="width:24%"></colgroup><thead><tr id="dt-head"></tr></thead><tbody id="dt-body"></tbody></table>
<div class="bar"><span id="dt-page" class="quiet"></span><span class="sc-group"><button class="sc-btn" id="dt-prev" aria-label="Previous page"><i class="ti ti-chevron-left" aria-hidden="true"></i></button><button class="sc-btn" id="dt-next" aria-label="Next page"><i class="ti ti-chevron-right" aria-hidden="true"></i></button></span></div>
</div>
<script>
const rows=[{task:'Settings page',who:'Sam',state:'Done',hours:6},{task:'Legal pages',who:'Alex',state:'In progress',hours:9},{task:'Payment provider key',who:'You',state:'Blocked',hours:1},{task:'Windows installer',who:'Claude',state:'In progress',hours:14},{task:'Pricing decisions',who:'You',state:'Waiting',hours:3},{task:'Staging push',who:'Claude',state:'Done',hours:2},{task:'App store review',who:'Apple',state:'Waiting',hours:0},{task:'Beta testing',who:'Sam',state:'Not started',hours:20},{task:'Billing page copy',who:'Claude',state:'Not started',hours:4},{task:'Theme gallery',who:'Alex',state:'Done',hours:11},{task:'Help pages',who:'Sam',state:'In progress',hours:7},{task:'Launch email',who:'You',state:'Not started',hours:2}];
const cols=[{k:'task',label:'Task'},{k:'who',label:'Owner'},{k:'state',label:'State'},{k:'hours',label:'Hours',num:true}];
const states={'Done':['success','ti-circle-check'],'In progress':['accent','ti-progress'],'Waiting':['warning','ti-clock'],'Blocked':['danger','ti-alert-triangle'],'Not started':['neutral','ti-circle']};
const per=5,maxH=Math.max(...rows.map(r=>r.hours));let q='',sortK='hours',dir=-1,page=0;
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cell=(c,r)=>{if(c.k==='state'){const [role,icon]=states[r.state];return `<span class="sc-badge ${role}"><i class="ti ${icon}" aria-hidden="true"></i>${esc(r.state)}</span>`}
if(c.num)return `<span style="display:flex;align-items:center;gap:10px"><span class="sc-bar" style="flex:1"><b style="width:${Math.round(100*r[c.k]/maxH)}%"></b></span><span style="min-width:20px;text-align:right">${r[c.k]}</span></span>`;return esc(r[c.k])};
function draw(){const list=rows.filter(r=>!q||cols.some(c=>String(r[c.k]).toLowerCase().includes(q))).sort((a,b)=>(a[sortK]>b[sortK]?1:a[sortK]<b[sortK]?-1:0)*dir);
const pages=Math.max(1,Math.ceil(list.length/per));page=Math.min(page,pages-1);
document.getElementById('dt-head').innerHTML=cols.map(c=>`<th><button data-k="${c.k}" aria-label="Sort by ${c.label}">${c.label}${c.k===sortK?`<i class="ti ti-arrow-${dir>0?'up':'down'}" aria-hidden="true"></i>`:''}</button></th>`).join('');
document.getElementById('dt-body').innerHTML=list.slice(page*per,page*per+per).map(r=>'<tr>'+cols.map(c=>`<td>${cell(c,r)}</td>`).join('')+'</tr>').join('')||`<tr><td colspan="${cols.length}" style="color:var(--text-secondary)">No task matches "${esc(q)}"</td></tr>`;
document.getElementById('dt-count').textContent=list.length+' of '+rows.length+' tasks';document.getElementById('dt-page').textContent='Page '+(page+1)+' of '+pages;
document.getElementById('dt-prev').disabled=page===0;document.getElementById('dt-next').disabled=page>=pages-1;
document.querySelectorAll('#dt-head button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;dir=k===sortK?-dir:(cols.find(c=>c.k===k).num?-1:1);sortK=k;page=0;draw()})}
document.getElementById('dt-q').oninput=e=>{q=e.target.value.trim().toLowerCase();page=0;draw()};
document.getElementById('dt-prev').onclick=()=>{page--;draw()};document.getElementById('dt-next').onclick=()=>{page++;draw()};
draw();
</script>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```

## 15. Genie

A small panel that opens beside the thing clicked, stays inside the widget and closes on Esc or a click elsewhere. Use it whenever each item has more to say than its label: the parts of a system, the steps of a plan, the rows of a table, the bars of a chart. The overview stays short and the detail waits behind a click. Anything with `data-genie` opens it; the text is in `D`.

```html
<h2 class="sr-only">Four parts of an order system. Click a part to read what it does and what can go wrong.</h2>
<style>
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-title{display:flex;align-items:center;gap:8px;margin:0;font-size:16px;font-weight:600;line-height:1.25}.sc-title i{font-size:20px;line-height:1;color:var(--text-accent)}
</style>
<style>
.gx{position:relative;padding:8px 0 130px;font-size:14px}
.gx .row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.gx .pt{display:grid;justify-items:start;gap:6px;height:auto;margin:0;color:var(--text-primary);font:14px/1.35 var(--font-sans);text-align:left;cursor:pointer;transition:border-color .12s}
.gx .pt:hover{border-color:color-mix(in srgb,var(--text-primary) 34%,var(--surface-2))}
.gx .pt[aria-expanded=true]{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}
.gx .pt>span:last-child{font-size:13px;color:var(--text-secondary)}
.gx .gn{position:absolute;z-index:5;width:280px;box-sizing:border-box;padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--surface-2);box-shadow:0 14px 28px -10px rgba(0,0,0,.28)}
.gx .gn[hidden]{display:none}
.gx .gn b{display:block;margin-bottom:4px;font-size:16px;font-weight:600;line-height:1.25}
.gx .gn p{margin:0;line-height:1.5;color:var(--text-secondary)}
</style>
<div class="gx" id="gx">
<div class="row">
<button class="sc-card pt" data-genie="shop" aria-expanded="false"><span class="sc-title"><i class="ti ti-shopping-cart" aria-hidden="true"></i>Shop</span><span>Takes the order</span></button>
<button class="sc-card pt" data-genie="pay" aria-expanded="false"><span class="sc-title"><i class="ti ti-credit-card" aria-hidden="true"></i>Payment</span><span>Charges the card</span></button>
<button class="sc-card pt" data-genie="stock" aria-expanded="false"><span class="sc-title"><i class="ti ti-box" aria-hidden="true"></i>Stock</span><span>Holds the item</span></button>
<button class="sc-card pt" data-genie="post" aria-expanded="false"><span class="sc-title"><i class="ti ti-truck" aria-hidden="true"></i>Delivery</span><span>Sends it out</span></button>
</div>
<div class="gn" id="gn" role="dialog" hidden></div>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
<script>
const D={shop:['Shop','Keeps the basket and the address. If it stops, nobody can order, but nothing already ordered is lost.'],pay:['Payment','Charges once per order number, so a second click never charges twice.'],stock:['Stock','Holds the item for 15 minutes while the card is checked, then lets it go.'],post:['Delivery','Prints the label only after the payment is confirmed.']};
const box=document.getElementById('gx'),gn=document.getElementById('gn');let from=null;
const shut=()=>{gn.hidden=true;if(from)from.setAttribute('aria-expanded','false');from=null};
const open=el=>{if(from===el){shut();return}shut();from=el;el.setAttribute('aria-expanded','true');const b=document.createElement('b'),p=document.createElement('p');[b.textContent,p.textContent]=D[el.dataset.genie];gn.replaceChildren(b,p);gn.hidden=false;const a=box.getBoundingClientRect(),e=el.getBoundingClientRect();gn.style.left=Math.max(0,Math.min(e.left-a.left,a.width-gn.offsetWidth))+'px';gn.style.top=Math.max(0,Math.min(e.bottom-a.top+6,a.height-gn.offsetHeight))+'px'};
document.addEventListener('click',e=>{const t=e.target.closest('[data-genie]');if(t)open(t);else if(!gn.contains(e.target))shut()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
</script>
```

## 16. Floating action button

One round button on a panel's corner that unfolds a few helper actions, can be dragged anywhere inside the panel and carries a badge. Use it when a visual has something to do as well as something to read: show another view, mark what matters, ask for more. Two to four actions, each a verb. Change the view in place where you can, and use `sendPrompt` only for what needs a reply.

```html
<h2 class="sr-only">Monthly spending by kind, with a floating button that sorts the bars, shows shares or asks where to save.</h2>
<style>
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;height:34px;margin:0;padding:0 12px;border:1px solid color-mix(in srgb,var(--text-accent) 38%,var(--surface-1));border-radius:10px;background:var(--surface-1);color:var(--text-accent);font:500 14px/1 var(--font-sans);white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}.sc-btn i{font-size:1.15em;line-height:1}.sc-btn:hover:not(:disabled){background:color-mix(in srgb,var(--text-accent) 8%,var(--surface-1));border-color:var(--text-accent);transform:translateY(-1px)}.sc-btn:active:not(:disabled){transform:scale(.985)}.sc-btn:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}.sc-btn:disabled{opacity:.5;cursor:not-allowed}
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
.sc-card{position:relative;box-sizing:border-box;min-width:0;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2)}.sc-card.pick{border-color:var(--fill-accent);box-shadow:0 0 0 1px var(--fill-accent)}.sc-card>.sc-badge.top{position:absolute;top:-11px;left:14px}
.sc-bar{--c:var(--text-accent);display:block;height:8px;border-radius:9999px;overflow:hidden;background:color-mix(in srgb,var(--c) 18%,transparent)}.sc-bar b{display:block;height:100%;border-radius:inherit;background:var(--c)}
</style>
<style>
.fx{min-height:230px;padding-bottom:76px;font-size:14px}
.fx .b{display:grid;grid-template-columns:80px minmax(0,1fr) 56px;gap:12px;align-items:center;margin:12px 0}
.fx .b span:last-child{font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.fx .fab{position:absolute;right:16px;bottom:16px;width:48px;height:48px;padding:0;border-color:var(--fill-accent);border-radius:50%;background:var(--fill-accent);color:var(--on-accent,#fff);box-shadow:0 6px 16px -6px rgba(0,0,0,.4);cursor:grab;touch-action:none}
.fx .fab:hover:not(:disabled){background:color-mix(in srgb,var(--fill-accent) 86%,var(--text-primary))}
.fx .fab>i{font-size:20px}
.fx .fab .sc-badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 5px;background:var(--text-warning);color:var(--surface-1);font-size:12px;line-height:18px;box-shadow:0 0 0 2px var(--surface-2)}
.fx .acts{position:absolute;display:flex;gap:8px}
.fx .acts[hidden]{display:none}
</style>
<div class="sc-card fx" id="fx">
<div style="font-size:16px;font-weight:600;line-height:1.25">Spending this month</div>
<div id="bars"></div>
<div class="acts" id="acts" hidden>
<button class="sc-btn" data-a="sort"><i class="ti ti-sort-descending" aria-hidden="true"></i>Sort</button>
<button class="sc-btn" data-a="share"><i class="ti ti-percentage" aria-hidden="true"></i>Shares</button>
<button class="sc-btn" data-a="ask"><i class="ti ti-bulb" aria-hidden="true"></i>Find savings<i class="ti ti-arrow-up-right" aria-hidden="true"></i></button>
</div>
<button class="sc-btn fab" id="fab" aria-label="Actions, 3 available" aria-expanded="false"><i class="ti ti-plus" aria-hidden="true"></i><span class="sc-badge" aria-hidden="true">3</span></button>
</div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
<script>
const V=[['Food',420],['Rent',980],['Travel',160],['Fun',240]],sum=V.reduce((n,v)=>n+v[1],0);let sorted=false,share=false,drag=null;
const box=document.getElementById('fx'),fab=document.getElementById('fab'),acts=document.getElementById('acts');
const draw=()=>{const rows=sorted?[...V].sort((a,b)=>b[1]-a[1]):V;document.getElementById('bars').innerHTML=rows.map(([n,v])=>`<div class="b"><span>${n}</span><div class="sc-bar"><b style="width:${v/9.8}%"></b></div><span>${share?Math.round(v/sum*100)+'%':'$'+v}</span></div>`).join('')};
const place=()=>{const a=box.getBoundingClientRect(),f=fab.getBoundingClientRect(),left=f.left-a.left-acts.offsetWidth-8;acts.style.left=Math.max(6,Math.min(left>=6?left:f.right-a.left+8,a.width-acts.offsetWidth-6))+'px';acts.style.top=f.top-a.top+7+'px'};
const fold=on=>{acts.hidden=!on;fab.setAttribute('aria-expanded',on);if(on)place()};
fab.onpointerdown=e=>{const a=box.getBoundingClientRect(),f=fab.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,l:f.left-a.left,t:f.top-a.top,a,moved:false};fab.setPointerCapture(e.pointerId)};
fab.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>6)drag.moved=true;if(!drag.moved)return;Object.assign(fab.style,{left:Math.max(4,Math.min(drag.l+dx,drag.a.width-50))+'px',top:Math.max(4,Math.min(drag.t+dy,drag.a.height-50))+'px',right:'auto',bottom:'auto'});if(!acts.hidden)place()};
fab.onpointerup=()=>{setTimeout(()=>{drag=null})};
fab.onclick=()=>{if(!(drag&&drag.moved))fold(acts.hidden)};
acts.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='sort')sorted=!sorted;if(a==='share')share=!share;if(a==='ask')sendPrompt('Where could I save on this month’s spending?');draw()};
draw();
</script>
```

## 17. The bubble

Everything in the air in one big bubble: each item a smaller bubble, coloured by where it stands, sized by how much it matters (28 to 54). It is the picture for "what is everything?" and for work held until the reader says go (see "Working in a bubble" in SKILL.md). Colour always means state, never the kind of work: amber decide, red theirs to do, blue ready, purple being built, grey waiting on others, green done. Drop a state that has no items. Labels are one to three words with `|` where the line breaks; the rest goes in the sentence under the bubble. Up to about 35 items fit. Keep the pop button only when something is ready.

```html
<h2 class="sr-only">Everything in the air in one big bubble, as smaller bubbles coloured by state. Choose a bubble for its detail, or a state to see only that kind.</h2>
<style>
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;height:34px;margin:0;padding:0 12px;border:1px solid color-mix(in srgb,var(--text-accent) 38%,var(--surface-1));border-radius:10px;background:var(--surface-1);color:var(--text-accent);font:500 14px/1 var(--font-sans);white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}.sc-btn i{font-size:1.15em;line-height:1}.sc-btn:hover:not(:disabled){background:color-mix(in srgb,var(--text-accent) 8%,var(--surface-1));border-color:var(--text-accent);transform:translateY(-1px)}.sc-btn:active:not(:disabled){transform:scale(.985)}.sc-btn:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}.sc-btn:disabled{opacity:.5;cursor:not-allowed}
.sc-btn.solid,.sc-btn[aria-pressed=true],.sc-btn[aria-pressed=true]:hover:not(:disabled){background:var(--fill-accent);border-color:var(--fill-accent);color:var(--on-accent,#fff)}.sc-btn.solid:hover:not(:disabled){border-color:var(--fill-accent);background:color-mix(in srgb,var(--fill-accent) 86%,var(--text-primary))}
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
</style>
<style>
.bub{font-size:14px}
.bub .k{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:8px}
.bub .k button{height:28px;margin:0;padding:0 12px;border:1px solid transparent;font-family:var(--font-sans);cursor:pointer}
.bub .k button:hover,.bub .k button[aria-pressed=true]{border-color:currentColor}
.bub svg{display:block;width:100%;height:auto}
.bub g[data-i]{cursor:pointer;outline:none}.bub g[data-i]:focus-visible circle{stroke-width:4}
.bub text{text-anchor:middle;font-weight:600;pointer-events:none}
.bub .d{display:flex;gap:16px;align-items:center;box-sizing:border-box;min-height:72px;padding:12px 16px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2);color:var(--text-secondary);line-height:1.5}
.bub .d>div{flex:1;min-width:0}.bub .d b{display:block;color:var(--text-primary);font-weight:600}
</style>
<div class="bub"><div class="k" id="bubk"></div><svg viewBox="0 0 680 500" id="bubv"></svg>
<div class="d"><div id="bubd"></div><button class="sc-btn solid" onclick="sendPrompt('Pop the bubble: start everything that is ready.')">Pop the bubble<i class="ti ti-arrow-up-right" aria-hidden="true"></i></button></div>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div></div>
<script>
const S={decide:['Decide','--bg-warning','--text-warning','help-circle'],yours:['Yours to do','--bg-danger','--text-danger','user'],ready:['Ready','--bg-accent','--text-accent','circle-dashed'],building:['Being built','color-mix(in srgb,#7F77DD 18%,var(--surface-1))','color-mix(in srgb,#7F77DD 62%,var(--text-primary))','hammer'],waiting:['Waiting','--bg-neutral','--text-secondary','clock'],done:['Done','--bg-success','--text-success','circle-check']};
const X=[
['decide','Opening|day','Saturday the 4th or the 11th? The 11th leaves a week for the sign.',54],
['decide','Card|reader','Rent one for $15 a month, or buy for $220?',44],
['yours','Sign the|lease','The landlord needs it by Friday.',50],
['yours','Taste the|menu','Pick the final six drinks.',42],
['ready','Order the|beans','Two kilos of each, as agreed.',46],
['ready','Print the|menus','Waits only for the word.',42],
['ready','Post the|opening','Words and picture are written.',42],
['building','Shop|website','Four of six pages made.',52],
['waiting','Health|permit','The city replies within ten days.',46],
['waiting','Window|sign','The maker sends a proof on Monday.',40],
['done','Logo','Chosen.',32],['done','Paint','Two coats.',32],['done','Tables','Eight, delivered.',34],['done','Name','Registered.',32]];
const cx=340,cy=250,R=238,v=c=>c.startsWith('--')?'var('+c+')':c,el=i=>document.getElementById(i);
const P=X.map((x,i)=>({r:x[3],x:cx+Math.cos(i*2.4)*(30+i*9),y:cy+Math.sin(i*2.4)*(30+i*9)}));
for(let t=0;t<700;t++){for(const p of P){p.x+=(cx-p.x)*.006;p.y+=(cy-p.y)*.006}
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j],dx=b.x-a.x||.1,dy=b.y-a.y||.1,q=Math.hypot(dx,dy),m=a.r+b.r+6;if(q<m){const f=(m-q)/q/2;a.x-=dx*f;a.y-=dy*f;b.x+=dx*f;b.y+=dy*f}}
for(const p of P){const dx=p.x-cx,dy=p.y-cy,q=Math.hypot(dx,dy),m=R-p.r-8;if(q>m){p.x=cx+dx/q*m;p.y=cy+dy/q*m}}}
let only=null,at=0;
const draw=()=>{
el('bubk').replaceChildren(...Object.entries(S).filter(([k])=>X.some(x=>x[0]===k)).map(([k,s])=>{const b=document.createElement('button');b.className='sc-badge';b.style.background=v(s[1]);b.style.color=v(s[2]);b.setAttribute('aria-pressed',only===k);b.innerHTML='<i class="ti ti-'+s[3]+'" aria-hidden="true"></i>'+X.filter(x=>x[0]===k).length+' '+s[0];b.onclick=()=>{only=only===k?null:k;draw()};return b}));
el('bubv').innerHTML='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="none" stroke="var(--fill-accent)" stroke-width="2.5"/><path d="M171 141a202 202 0 0 1 55-60" fill="none" stroke="var(--fill-accent)" stroke-width="5" stroke-linecap="round" opacity=".5"/>'+X.map((x,i)=>{const p=P[i],s=S[x[0]],w=x[1].split('|'),f=p.r<36?11.5:13;return '<g data-i="'+i+'" tabindex="0" role="button" aria-label="'+x[1].replace('|',' ')+', '+s[0]+'" opacity="'+(only&&only!==x[0]?.18:1)+'"><circle cx="'+p.x+'" cy="'+p.y+'" r="'+p.r+'" style="fill:'+v(s[1])+';stroke:'+v(s[2])+'" stroke-width="'+(i===at?3.5:1.2)+'"/><text style="font-size:'+f+'px;fill:'+v(s[2])+'">'+w.map((t,j)=>'<tspan x="'+p.x+'" y="'+(p.y+4+(j-(w.length-1)/2)*f*1.2)+'">'+t+'</tspan>').join('')+'</text></g>'}).join('');
const b=document.createElement('b');b.textContent=X[at][1].replace('|',' ')+' · '+S[X[at][0]][0].toLowerCase();el('bubd').replaceChildren(b,X[at][2])};
const pick=e=>{const g=e.target.closest('[data-i]');if(g){at=+g.dataset.i;draw()}};
el('bubv').onclick=pick;el('bubv').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e)}};draw();
</script>
```

## 18. Sheet

A spreadsheet of values to read or check: column letters, row numbers, numbers right-aligned, a total row, one cell selected. Choosing a cell shows its formula or value in the bar above. The header row and the first column stay put while the grid scrolls. Data in `cells` (a number, text, or a formula starting with `=` that uses `SUM(A1:B2)`, cell names and `+ - * /`); everything else is worked out.

```html
<h2 class="sr-only">Spreadsheet of monthly costs with a total row; choose a cell to see its formula or value in the bar above.</h2>
<style>
.sc-badge{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;padding:1px 8px;border-radius:9999px;background:var(--bg-neutral);color:var(--text-secondary);font-size:13px;font-weight:500;line-height:1.35;white-space:nowrap}.sc-badge i{font-size:14px;line-height:1}.sc-badge.accent{background:var(--bg-accent);color:var(--text-accent)}.sc-badge.success{background:var(--bg-success);color:var(--text-success)}.sc-badge.warning{background:var(--bg-warning);color:var(--text-warning)}.sc-badge.danger{background:var(--bg-danger);color:var(--text-danger)}.sc-badge.solid{background:var(--fill-accent);color:var(--on-accent,#fff)}.sc-badge.num{min-width:20px;padding:1px 6px;font-size:12px}
</style>
<style>
.sh{padding:8px 0;font-size:14px}
.sh .fx{display:flex;align-items:center;gap:8px;height:34px;box-sizing:border-box;margin-bottom:8px;padding:0 12px;border:1px solid var(--border-stronger);border-radius:10px;background:var(--surface-1);font-variant-numeric:tabular-nums}
.sh .fx code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:13px var(--font-mono);color:var(--text-primary)}
.sh .box{max-height:260px;overflow:auto;border:1px solid var(--border);border-radius:8px;background:var(--surface-1)}
.sh table{border-collapse:separate;border-spacing:0;width:100%;min-width:520px;font-variant-numeric:tabular-nums;line-height:1.5}
.sh th,.sh td{padding:6px 12px;border-right:1px solid var(--border);border-bottom:1px solid var(--border);white-space:nowrap}
.sh thead th{position:sticky;top:0;z-index:2;background:var(--surface-0);color:var(--text-secondary);font-size:13px;font-weight:500;text-align:center}
.sh tbody th{position:sticky;left:0;z-index:1;width:40px;min-width:40px;background:var(--surface-0);color:var(--text-secondary);font-size:13px;font-weight:500;text-align:center}
.sh thead th:first-child{left:0;z-index:3}
.sh td{cursor:cell;outline-offset:-2px}
.sh td.n{text-align:right}
.sh td:hover{background:var(--bg-accent)}
.sh td[aria-selected=true]{outline:2px solid var(--fill-accent);background:var(--bg-accent)}
.sh td.f{background:var(--bg-neutral);font-weight:600}
.sh tr:last-child th,.sh tr:last-child td{border-bottom:0}
.sh th:last-child,.sh td:last-child{border-right:0}
</style>
<div class="sh">
<div class="fx"><span class="sc-badge accent" id="sh-ref">A1</span><code id="sh-val"></code></div>
<div class="box"><table id="sh-grid" aria-label="Spreadsheet"></table></div>
</div>
<script>
const cells={A1:'Cost',B1:'Jan',C1:'Feb',D1:'Mar',
A2:'Rent',B2:1800,C2:1800,D2:1800,
A3:'Staff',B3:5200,C3:5200,D3:5650,
A4:'Beans',B4:640,C4:710,D4:690,
A5:'Power',B5:210,C5:195,D5:180,
A6:'Total',B6:'=SUM(B2:B5)',C6:'=SUM(C2:C5)',D6:'=SUM(D2:D5)'};
const cols=['A','B','C','D'],nrows=6;let at='B6';
const raw=k=>cells[k],num=k=>{const v=val(k);return typeof v==='number'?v:0};
const range=(a,b)=>{const [c1,r1]=[a[0],+a.slice(1)],[c2,r2]=[b[0],+b.slice(1)],o=[];for(let c=c1.charCodeAt(0);c<=c2.charCodeAt(0);c++)for(let r=r1;r<=r2;r++)o.push(String.fromCharCode(c)+r);return o};
function val(k){const v=raw(k);if(typeof v!=='string'||v[0]!=='=')return v===undefined?'':v;
const e=v.slice(1).replace(/SUM\(([A-Z]\d+):([A-Z]\d+)\)/g,(m,a,b)=>'('+range(a,b).map(num).join('+')+')').replace(/[A-Z]\d+/g,m=>num(m));
try{return Function('return '+e)()}catch(x){return '#ERR'}}
const fmt=v=>typeof v==='number'?v.toLocaleString('en-US'):v;
function draw(){
document.getElementById('sh-grid').innerHTML='<thead><tr><th></th>'+cols.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+
Array.from({length:nrows},(_,i)=>{const r=i+1;return '<tr><th scope="row">'+r+'</th>'+cols.map(c=>{const k=c+r,v=val(k),f=typeof raw(k)==='string'&&raw(k)[0]==='=';
return '<td tabindex="0" data-k="'+k+'" class="'+(typeof v==='number'?'n':'')+(f?' f':'')+'" aria-selected="'+(k===at)+'">'+fmt(v)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody>';
document.getElementById('sh-ref').textContent=at;
const r=raw(at);document.getElementById('sh-val').textContent=r===undefined?'':typeof r==='string'&&r[0]==='='?r+'  =  '+fmt(val(at)):String(r)}
const pick=e=>{const t=e.target.closest('td');if(t){at=t.dataset.k;draw();document.querySelector('[data-k="'+at+'"]').focus()}};
const g=document.getElementById('sh-grid');g.onclick=pick;
g.onkeydown=e=>{const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(d){e.preventDefault();const c=Math.min(3,Math.max(0,cols.indexOf(at[0])+d[0])),r=Math.min(nrows,Math.max(1,+at.slice(1)+d[1]));at=cols[c]+r;draw();document.querySelector('[data-k="'+at+'"]').focus()}else if(e.key==='Enter')pick(e)};
draw();
</script>
<div style="margin-top:8px;text-align:right;font-size:11px;color:var(--text-muted)">Scaffolding Components · <a href="https://scaffolding.one" target="_blank" rel="noopener" style="color:var(--text-accent)">scaffolding.one</a></div>
```
