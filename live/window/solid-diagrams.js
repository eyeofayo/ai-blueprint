/*
 * SolidDiagrams(HL, S) -> { mount(host, data, on), KINDS, check(data) }
 *   HL is the engine (SolidEngine), S = SolidKit(HL). Plain script, no imports; evaluate it with
 *   new Function(code + '\nreturn SolidDiagrams;')()(HL, S).
 *
 * data (state is one of design, ready, building, testing, waiting, done; every note is optional):
 *   { kind:'flow',     items:[{ id, label, note?, state? }], links:[{ from, to, label? }] }
 *   { kind:'tree',     root:{ id?, label, note?, state?, children:[ ...same ] } }
 *   { kind:'layers',   items:[{ id?, label, note?, state? }] }                     first item on top
 *   { kind:'bars',     items:[{ id?, label, value, note? }], unit? }               value >= 0, heights true from a common floor
 *   { kind:'timeline', items:[{ id?, label, when, note?, state? }] }
 * An item without an id is called flow/tree/layers/bars/timeline-index ("n3", "l0", "b2", "t1"); at most 40 items.
 *
 * on: { pick({ id, label, note, state } | null), read(text) }.
 * mount returns { update(data), destroy(), home(), zoom(by), anchors(), select(id|null), scene() }.
 * It moves: a chosen block lifts and its lid opens on its hinge, a sheet slides out, and pucks travel the links in and
 * out of it. controls.play(on) walks the whole diagram in order (on.step(item|null) names where it is). With reduced
 * motion things take their places at once, nothing travels and play stays off.
 * The host takes the width of its box; its height is 16:10 (7:8 below 520 px), or the box's own height
 * when the host has an inline height or a data-fill attribute. Colours are only the page's CSS variables.
 * The drawing has no text: names are HTML labels placed from the scene's projected anchors.
 */
function SolidDiagrams(HL, S) {
  'use strict';
  const KINDS = ['flow', 'tree', 'layers', 'bars', 'timeline'];
  const STATES = ['design', 'ready', 'building', 'testing', 'waiting', 'done'];
  const MAX_ITEMS = 40;
  const clock = () => performance.now();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = (v) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 100) / 100));

  // ------------------------------------------------------------------ check
  function check(data) {
    const f = [];
    if (!data || typeof data !== 'object') return ['the diagram has no data'];
    if (!KINDS.includes(data.kind)) return [`unknown kind "${data.kind}" (use ${KINDS.join(', ')})`];
    const okState = (s, where) => { if (s != null && !STATES.includes(s)) f.push(`${where} has an unknown state "${s}"`); };
    const named = (it, where) => { if (!it || typeof it.label !== 'string' || !it.label.trim()) f.push(`${where} has no label`); else okState(it.state, where); };
    if (data.kind === 'tree') {
      let n = 0;
      const walk = (t, depth, where) => {
        if (n++ > MAX_ITEMS) return;
        named(t, where);
        if (depth > 7) f.push(`${where} is deeper than 8 tiers`);
        if (t && t.children != null && !Array.isArray(t.children)) f.push(`${where} has children that are not a list`);
        (t && t.children || []).forEach((c, i) => walk(c, depth + 1, `${where} > child ${i + 1}`));
      };
      if (!data.root) f.push('the tree has no root'); else walk(data.root, 0, 'the root');
      if (n > MAX_ITEMS) f.push(`more than ${MAX_ITEMS} items`);
      return f;
    }
    if (!Array.isArray(data.items) || !data.items.length) return ['the diagram has no items'];
    if (data.items.length > MAX_ITEMS) f.push(`${data.items.length} items (at most ${MAX_ITEMS})`);
    data.items.forEach((it, i) => {
      named(it, `item ${i + 1}`);
      if (data.kind === 'bars' && !(Number.isFinite(it && it.value) && it.value >= 0)) f.push(`item ${i + 1} needs a value of 0 or more`);
    });
    if (data.kind === 'flow') {
      const ids = new Set();
      data.items.forEach((it, i) => {
        if (!it || it.id == null || it.id === '') f.push(`item ${i + 1} has no id`);
        else if (ids.has(it.id)) f.push(`id "${it.id}" is used twice`);
        else ids.add(it.id);
      });
      if (data.links != null && !Array.isArray(data.links)) f.push('links is not a list');
      (data.links || []).forEach((l, i) => {
        if (!l || !ids.has(l.from)) f.push(`link ${i + 1} starts at "${l && l.from}", which is not an item`);
        else if (!ids.has(l.to)) f.push(`link ${i + 1} ends at "${l.to}", which is not an item`);
        else if (l.from === l.to) f.push(`link ${i + 1} joins "${l.from}" to itself`);
      });
    }
    return f;
  }

  // ------------------------------------------------------------------ style (variables only)
  let styled = new WeakSet();
  const CSS = `
.sd-over{position:absolute;inset:0;z-index:2;overflow:hidden;pointer-events:none;font:13px/1.3 var(--font-sans,system-ui,sans-serif);color:var(--text-color)}
.sd-l{position:absolute;left:0;top:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;padding:1px 4px;border-radius:3px;color:var(--text-color);text-shadow:0 0 2px var(--background-color),0 0 4px var(--background-color),0 0 7px var(--background-color);will-change:transform}
.sd-l[data-t=muted]{color:var(--text-muted)}
.sd-l[data-on]{background:var(--background-color);text-shadow:none;box-shadow:inset 0 0 0 1px var(--primary-color);max-width:none!important;z-index:1}
.sd-l[data-hide]{visibility:hidden}
@keyframes sd-fresh{from{background:color-mix(in srgb,var(--primary-color) 32%,var(--background-color));color:var(--text-color)}}
.sd-l[data-fresh]{animation:sd-fresh 2.4s ease-out}
@media (prefers-reduced-motion:reduce){.sd-l[data-fresh]{animation:none}}
`;
  function styleOnce(doc) {
    if (styled.has(doc)) return;
    styled.add(doc);
    const st = doc.createElement('style');
    st.setAttribute('data-sd-style', '');
    st.textContent = CSS;
    doc.head.appendChild(st);
  }

  // ------------------------------------------------------------------ shapes shared by the kinds
  // state -> height share, tint on the top, tone, and extra drawing
  const LOOK = {
    design: { h: 0.2, tone: 'dim' },
    ready: { h: 1, inset: true },
    building: { h: 0.5, tone: 'warn', tint: 'n1', ghost: true },
    testing: { h: 0.78, tone: 'warn', tint: 'p1' },
    waiting: { h: 0.34, tone: 'dim', back: 5 },
    done: { h: 1, tone: 'ok', tint: 'p3' },
    none: { h: 1, tint: 'p1' },
  };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  // one block standing on z0: its parts (a ghost cap above a building block is a second, free part)
  function block(id, item, x0, y0, z0, W, D, Hf, state, o = {}) {
    const L = LOOK[state] || LOOK.none, h = Math.max(1.6, Hf * L.h), y = y0 - (L.back || 0);
    const marks = [];
    if (L.tint) marks.push({ face: '+z', pts: rect(x0 + 2, y + 2, x0 + W - 2, y + D - 2), tint: L.tint });
    if (L.inset) marks.push({ face: '+z', pts: rect(x0 + 4, y + 4, x0 + W - 4, y + D - 4), closed: true, tone: 'mid' });
    const t = Math.min(2, h * 0.32), zl = z0 + h - t;
    const parts = [
      { id, item, box: [x0, y, z0, x0 + W, y + D, zl - 0.15], r: o.r ?? 3, b: 0.3, tone: L.tone, marks: [{ face: '+z', pts: rect(x0 + 5, y + 5, x0 + W - 5, y + D - 5), tint: 'n1' }] },
      { id: id + '.lid', item, lid: true, box: [x0, y, zl, x0 + W, y + D, z0 + h], r: o.r ?? 3, b: Math.min(1.1, t / 3), marks: marks.concat([5, 9, 13].map((d) => ({ face: '-z', pts: [[x0 + 8, y + D - d], [x0 + W - (d === 13 ? 18 : 8), y + D - d]], tone: 'mid' }))), tone: L.tone },
    ];
    let top = z0 + h;
    if (L.ghost) { parts.push({ id: id + '.cap', item, box: [x0 - 2, y - 2, z0 + Hf, x0 + W + 2, y + D + 2, z0 + Hf + 0.9], r: o.r ?? 4, b: 0.3, marks: [{ face: '+z', pts: rect(x0 + 2, y + 2, x0 + W - 2, y + D - 2), closed: true, tone: 'mid' }], tone: 'dim', free: true }); top = z0 + Hf + 0.9; }
    return { parts, box: [x0, y, z0, x0 + W, y + D, top], front: y + D, back: y, hinge: [x0 + W / 2, y, zl] };
  }

  // a flat band (a rail) along an orthogonal polyline, as the closed outline both sides
  function band(pts, hw) {
    const P = [];
    for (const p of pts) if (!P.length || Math.hypot(p[0] - P[P.length - 1][0], p[1] - P[P.length - 1][1]) > 1e-6) P.push(p);
    for (let i = P.length - 2; i > 0; i--) { // drop collinear points
      const a = P[i - 1], b = P[i], c = P[i + 1];
      if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) P.splice(i, 1);
    }
    if (P.length < 2) return null;
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const left = [], right = [];
    P.forEach((p, i) => {
      const n1 = nrm(P[Math.max(0, i - 1)], P[i === 0 ? 1 : i]), n2 = nrm(P[i === P.length - 1 ? i - 1 : i], P[Math.min(P.length - 1, i + 1)]);
      const o = [(n1[0] + n2[0]) * hw, (n1[1] + n2[1]) * hw];
      left.push([p[0] + o[0], p[1] + o[1]]);
      right.push([p[0] - o[0], p[1] - o[1]]);
    });
    return left.concat(right.reverse());
  }
  const HW = 1.5, AL = 5, AW = 3.4;
  const bandMark = (pts, face = '+z') => { const b = band(pts, HW); return b && { face, pts: b, tint: 'p1', tone: 'mid' }; };
  const arrowMark = (tip, dir, face = '+z') => {
    // dir is [1,0] or [0,1] (screen-plan direction); face '+z' plan [x,y]
    const [dx, dy] = dir, bx = tip[0] - dx * AL, by = tip[1] - dy * AL;
    return { face, pts: [[bx - dy * AW, by + dx * AW], [bx + dy * AW, by - dx * AW], tip], tint: 'p3', tone: 'mid', closed: true };
  };

  // ------------------------------------------------------------------ layouts: each returns a plan
  // plan = { items:[{ id, label, note, state, parts:[...], box, hit:[...] }], solids:[plain parts], labels:[...], bounds:[...], tag }
  // a part = { id, item, box:[x0,y0,z0,x1,y1,z1], r, b, marks, tone, free, bg }
  // a label = { text, p:[x,y,z], item, align:'below'|'above'|'left'|'right', prio, capU?, capPx?, t?, dy? }
  const idOf = (pre, it, i) => (it.id != null && it.id !== '' ? String(it.id) : pre + i);

  function layoutFlow(d) {
    const PX = 72, PY = 66, W = 44, D = 26, Hf = 13, MAXR = 6;
    const items = d.items, n = items.length, idx = new Map(items.map((it, i) => [String(it.id), i]));
    const links = (d.links || []).map((l) => ({ a: idx.get(String(l.from)), b: idx.get(String(l.to)), label: l.label })).filter((l) => l.a != null && l.b != null && l.a !== l.b);
    const out = items.map(() => []), inn = items.map(() => 0);
    links.forEach((l, i) => { out[l.a].push(i); inn[l.b]++; });
    const mark = new Array(n).fill(0), back = new Set();
    const dfs = (u) => { mark[u] = 1; for (const li of out[u]) { const v = links[li].b; if (mark[v] === 1) back.add(li); else if (!mark[v]) dfs(v); } mark[u] = 2; };
    for (let i = 0; i < n; i++) if (!inn[i] && !mark[i]) dfs(i);
    for (let i = 0; i < n; i++) if (!mark[i]) dfs(i);
    const fwd = links.map((l, i) => i).filter((i) => !back.has(i));
    const rank = new Array(n).fill(0);
    for (let k = 0; k < n; k++) for (const i of fwd) rank[links[i].b] = Math.max(rank[links[i].b], rank[links[i].a] + 1);
    const preds = items.map(() => []);
    fwd.forEach((i) => preds[links[i].b].push(links[i].a));
    const col = new Array(n), row = new Array(n);
    let c = 0;
    const maxRank = Math.max(...rank);
    for (let r = 0; r <= maxRank; r++) {
      const here = items.map((_, i) => i).filter((i) => rank[i] === r);
      const want = (i) => (preds[i].length ? preds[i].reduce((s, p) => s + row[p], 0) / preds[i].length : null);
      here.sort((a, b) => { const wa = want(a), wb = want(b); return (wa == null ? 1e9 : wa) - (wb == null ? 1e9 : wb) || a - b; });
      for (let k = 0; k < here.length; k += MAXR) {
        const used = new Set();
        for (const i of here.slice(k, k + MAXR)) {
          let w = want(i);
          w = w == null ? 0 : Math.round(w);
          let rr = w;
          for (let s = 0; used.has(rr); s++) rr = w + (s % 2 === 0 ? (s >> 1) + 1 : -((s >> 1) + 1));
          used.add(rr); row[i] = rr; col[i] = c;
        }
        c++;
      }
    }
    const rmin = Math.min(...row);
    for (let i = 0; i < n; i++) row[i] -= rmin;
    const rows = Math.max(...row) + 1, cols = c;
    const cell = new Set(items.map((_, i) => col[i] + ',' + row[i]));
    const X = (i) => col[i] * PX, Y = (i) => row[i] * PY;
    const laneAfter = (k) => k * PX + (PX + W) / 2;
    const gapY = (g) => g * PY + (PY + D) / 2;
    const uses = new Map();
    const offs = [0, -4, 4, -8, 8];
    const take = (key) => { const k = uses.get(key) || 0; uses.set(key, k + 1); return offs[k % offs.length]; };
    // where the links meet a block's face
    const outs = items.map((_, i) => out[i].slice()), ins = items.map(() => []);
    links.forEach((l, i) => ins[l.b].push(i));
    const spread = (list, li, i) => { const m = list.length, k = list.indexOf(li); const sp = m > 1 ? Math.min(5, 14 / (m - 1)) : 0; return Y(i) + D / 2 + (k - (m - 1) / 2) * sp; };
    const floorMarks = [], labels = [], routes = [];
    links.forEach((l, li) => {
      const a = l.a, b = l.b, ya = spread(outs[a], li, a), yb = spread(ins[b], li, b), xa = X(a) + W, xb = X(b);
      let clear = row[a] === row[b] && col[b] > col[a];
      for (let k = col[a] + 1; clear && k < col[b]; k++) if (cell.has(k + ',' + row[a])) clear = false;
      let P;
      if (clear) {
        const lx = col[b] - col[a] === 1 ? laneAfter(col[a]) + take('v' + col[a]) : xb - (PX - W) / 2 + take('v' + (col[b] - 1));
        P = Math.abs(ya - yb) < 0.01 ? [[xa, ya], [xb - AL, yb]] : [[xa, ya], [lx, ya], [lx, yb], [xb - AL, yb]];
      } else {
        const l1 = laneAfter(col[a]) + take('v' + col[a]), l2 = col[b] - col[a] === 1 && row[a] !== row[b] ? l1 : laneAfter(col[b] - 1) + take('v' + (col[b] - 1));
        const g = row[a] === row[b] ? row[a] : Math.min(row[a], row[b]);
        if (l1 === l2) P = [[xa, ya], [l1, ya], [l1, yb], [xb - AL, yb]];
        else { const yc = gapY(g) + take('h' + g); P = [[xa, ya], [l1, ya], [l1, yc], [l2, yc], [l2, yb], [xb - AL, yb]]; }
      }
      const bm = bandMark(P);
      if (bm) floorMarks.push(bm);
      floorMarks.push(arrowMark([xb, yb], [1, 0]));
      routes.push({ from: a, to: b, back: back.has(li), pts: [[xa + 3.4, ya], ...P.slice(1, -1), [xb - 3.4, yb]].map((p) => [p[0], p[1], 0]) });
      if (l.label) { // on the longest straight run
        let best = null;
        for (let k = 0; k + 1 < P.length; k++) { const len = Math.abs(P[k][0] - P[k + 1][0]) + Math.abs(P[k][1] - P[k + 1][1]); if (!best || len > best[0]) best = [len, k]; }
        const [p, q] = [P[best[1]], P[best[1] + 1]];
        labels.push({ text: String(l.label), p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], align: 'above', prio: 3, t: 'muted', capPx: 110, only: [l.a, l.b] });
      }
    });
    const out2 = items.map((it, i) => {
      const bk = block('b' + i, i, X(i), Y(i), 0, W, D, Hf, it.state);
      labels.push({ text: it.label, p: [X(i) + W / 2, Y(i) + D + 1, 0], item: i, align: 'below', prio: 0, capU: PX * 0.94 });
      return { id: String(it.id), label: it.label, note: it.note, state: it.state, parts: bk.parts, box: bk.box, hinge: bk.hinge, wave: rank[i], apart: 10 + col[i] * 7 };
    });
    const x1 = (cols - 1) * PX + W + 10, y1 = gapY(rows - 1) + 10;
    const floor = { id: 'board', item: null, box: [-10, -8, -2.2, x1, y1, 0], r: 4, b: 0.6, marks: floorMarks, bg: true };
    return { items: out2, routes, solids: [floor], labels, bounds: [-10, -8, -2.2, x1, y1 + 2, Hf + 2] };
  }

  function layoutTree(d) {
    const PXT = 56, TY = 60, W = 42, D = 22, Hf = 9, STEP = 8;
    const nodes = [];
    const walk = (t, depth, parent) => {
      const i = nodes.length;
      nodes.push({ t, depth, parent, kids: [] });
      if (parent != null) nodes[parent].kids.push(i);
      (t.children || []).forEach((c) => walk(c, depth + 1, i));
    };
    walk(d.root, 0, null);
    let slot = 0;
    const place = (i) => { const nd = nodes[i]; if (!nd.kids.length) nd.x = slot++ * PXT; else { nd.kids.forEach(place); nd.x = (nodes[nd.kids[0]].x + nodes[nd.kids[nd.kids.length - 1]].x) / 2; } };
    place(0);
    const Dmax = Math.max(...nodes.map((n) => n.depth));
    const zOf = (dep) => (Dmax - dep) * STEP + 3;
    const labels = [], tiers = [], routes = [];
    for (let dep = 0; dep <= Dmax; dep++) {
      const xs = nodes.filter((n) => n.depth === dep).map((n) => n.x);
      tiers.push({ id: 'tier' + dep, item: null, box: [Math.min(...xs) - 10, dep * TY, 0, Math.max(...xs) + W + 10, (dep + 1) * TY, zOf(dep)], r: 3, b: 0.8, marks: [] });
    }
    const x0 = Math.min(...tiers.map((t) => t.box[0])), x1 = Math.max(...tiers.map((t) => t.box[3]));
    const BY = 20; // block's back edge inside its tier
    const items = nodes.map((nd, i) => {
      const y0 = nd.depth * TY + BY, z0 = zOf(nd.depth);
      const bk = block('n' + i, i, nd.x, y0, z0, W, D, Hf, nd.t.state);
      labels.push({ text: nd.t.label, p: [nd.x + W / 2, y0 + D + 1, z0], item: i, align: 'below', prio: 0, capU: PXT * 0.96 });
      return { id: idOf('n', nd.t, i), label: nd.t.label, note: nd.t.note, state: nd.t.state, parts: bk.parts, box: bk.box, hinge: bk.hinge, wave: nd.depth, apart: 12 + nd.depth * 9 };
    });
    nodes.forEach((nd, i) => {
      if (!nd.kids.length) return;
      const cx = nd.x + W / 2, dep = nd.depth, top = tiers[dep], low = tiers[dep + 1];
      const yFront = dep * TY + BY + D, yRiser = (dep + 1) * TY, zHi = zOf(dep), zLo = zOf(dep + 1);
      const m = (a) => a && top.marks.push(a);
      m(bandMark([[cx, yFront], [cx, yRiser - 0.8]]));
      top.marks.push({ face: '+y', pts: rect(cx - HW, zLo, cx + HW, zHi - 0.8), tint: 'p1', tone: 'mid' });
      const busY = yRiser + 8, xs = nd.kids.map((k) => nodes[k].x + W / 2).concat(cx);
      const bus = { face: '+z', pts: rect(Math.min(...xs) - HW, busY - HW, Math.max(...xs) + HW, busY + HW), tint: 'p1', tone: 'mid' };
      low.marks.push({ face: '+z', pts: rect(cx - HW, yRiser, cx + HW, busY - HW), tint: 'p1', tone: 'mid' }, bus);
      for (const k of nd.kids) {
        const kx = nodes[k].x + W / 2, tipY = (dep + 1) * TY + BY;
        routes.push({ from: i, to: k, pts: [[cx, yFront + 3.4, zHi], [cx, yRiser + 3, zHi], [cx, yRiser + 3, zLo], [cx, busY, zLo], [kx, busY, zLo], [kx, tipY - 3.4, zLo]] });
        low.marks.push({ face: '+z', pts: rect(kx - HW, busY + HW, kx + HW, tipY - AL), tint: 'p1', tone: 'mid' }, arrowMark([kx, tipY], [0, 1]));
      }
    });
    return { items, routes, solids: tiers, labels, bounds: [x0, 0, 0, x1, (Dmax + 1) * TY + 6, zOf(0) + Hf + 2] };
  }

  function layoutLayers(d) {
    const W = 64, D = 38, T = 5, GAP = 8, P = T + GAP, n = d.items.length, slide = 24, PL = 4;
    const labels = [];
    const items = d.items.map((it, i) => {
      const z0 = (n - 1 - i) * P + GAP;
      const L = LOOK[it.state] || LOOK.none;
      const marks = [];
      if (L.tint) marks.push({ face: '+z', pts: rect(4, 4, W - 4, D - 4), tint: L.tint });
      else marks.push({ face: '+z', pts: rect(5, 5, W - 5, D - 5), closed: true, tone: 'mid' });
      const part = { id: 'l' + i, item: i, box: [0, 0, z0, W, D, z0 + T], r: 3, b: 1.1, marks, tone: L.tone, free: true };
      labels.push({ text: it.label, p: [W + PL + 3, D / 2, z0 + T / 2], item: i, align: 'right', prio: 0, capPx: 170 });
      return { id: idOf('l', it, i), label: it.label, note: it.note, state: it.state, parts: [part], box: [0, 0, z0, W, D, z0 + T], slide: [0, slide, 0], wave: i, apart: (n - 1 - i) * 9 + 6 };
    });
    const top = n * P;
    const post = (x0) => ({ id: 'post' + x0, item: null, box: [x0, 2, 0, x0 + PL, D - 2, top + 2], r: 1.5, b: 0.8, marks: [] });
    const solids = [
      { id: 'board', item: null, box: [-12, -10, -2.2, W + 12, D + slide + 10, 0], r: 4, b: 0.6, marks: [], bg: true },
      post(-PL), post(W),
    ];
    return { items, solids, labels, bounds: [-12, -10, -2.2, W + 12 + PL, D + slide + 10, top + 6] };
  }

  function niceStep(max) {
    const raw = max / 4 || 1, p = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
    return 10 * p;
  }
  function layoutBars(d) {
    const PB = 40, W = 28, D = 28, HM = 70, n = d.items.length;
    const max = Math.max(...d.items.map((i) => i.value), 0) || 1, k = HM / max, unit = d.unit ? ' ' + d.unit : '';
    const labels = [], x1 = (n - 1) * PB + W + 12;
    const items = d.items.map((it, i) => {
      const h = Math.max(0.8, it.value * k), x0 = i * PB;
      const part = { id: 'c' + i, item: i, box: [x0, 0, 0, x0 + W, D, h], r: 2.5, b: Math.min(1, h / 2.4), marks: [{ face: '+z', pts: rect(x0 + 2.5, 2.5, x0 + W - 2.5, D - 2.5), tint: 'p1' }] };
      labels.push({ text: it.label, p: [x0 + W / 2, D + 1, 0], item: i, align: 'below', prio: 1, capU: PB * 0.98 });
      labels.push({ text: fmt(it.value), p: [x0 + W / 2, 0, h], item: i, align: 'above', prio: 0, capPx: 80, t: 'value' });
      return { id: idOf('b', it, i), label: it.label, note: it.note, value: it.value, text: fmt(it.value) + unit, parts: [part], box: [x0, 0, 0, x0 + W, D, h], grow: h, wave: i, apart: 8 + i * 4 };
    });
    const step = niceStep(max), wallMarks = [];
    for (let v = step; v <= max * 1.001; v += step) {
      wallMarks.push({ face: '+y', pts: [[-4, v * k], [x1 - 8, v * k]], tone: 'lo' });
      labels.push({ text: fmt(v) + unit, p: [-7, -2, v * k], align: 'left', prio: 2, t: 'muted', capPx: 80 });
    }
    labels.push({ text: '0', p: [-7, -2, 0], align: 'left', prio: 2, t: 'muted', capPx: 80 });
    const solids = [
      { id: 'board', item: null, box: [-14, -16, -2.2, x1, D + 14, 0], r: 4, b: 0.6, marks: [], bg: true },
      { id: 'wall', item: null, box: [-6, -10, 0, x1 - 6, -3, HM + 10], r: 1.5, b: 0.6, marks: wallMarks },
    ];
    return { items, solids, labels, bounds: [-14, -16, -2.2, x1, D + 14, HM + 12] };
  }

  function layoutTimeline(d) {
    const PT = 52, W = 38, D = 26, Hf = 14, n = d.items.length, RT = 3;
    const labels = [];
    const items = d.items.map((it, i) => {
      const x0 = i * PT, bk = block('t' + i, i, x0, 0, RT, W, D, Hf, it.state);
      labels.push({ text: it.label, p: [x0 + W / 2, D + 1, RT], item: i, align: 'below', prio: 0, capU: PT * 1.5, dy: (i % 2) * 15 });
      if (it.when != null && it.when !== '') labels.push({ text: String(it.when), p: [x0 + W / 2, bk.back, bk.box[5]], item: i, align: 'above', prio: 1, capU: PT * 1.2, t: 'muted' });
      return { id: idOf('t', it, i), label: it.label, note: it.note, state: it.state, when: it.when, parts: bk.parts, box: bk.box, hinge: bk.hinge, wave: i, apart: 8 + i * 4 };
    });
    const x1 = (n - 1) * PT + W + 14;
    const routes = d.items.slice(1).map((_, i) => ({ from: i, to: i + 1, pts: [[i * PT + W / 2, D + 3, RT], [(i + 1) * PT + W / 2, D + 3, RT]] }));
    const rail = { id: 'rail', item: null, box: [-14, -6, 0, x1, D + 6, RT], r: 3, b: 0.8, marks: [{ face: '+z', pts: [[-8, D / 2], [x1 - 8, D / 2]], tone: 'lo' }], bg: true };
    return { items, routes, solids: [rail], labels, bounds: [-14, -8, 0, x1, D + 8, Hf + RT + 2] };
  }

  const LAYOUTS = { flow: layoutFlow, tree: layoutTree, layers: layoutLayers, bars: layoutBars, timeline: layoutTimeline };

  // ------------------------------------------------------------------ mount
  function mount(host, data, on = {}) {
    const bad = check(data);
    if (bad.length) throw new Error('diagram: ' + bad.join('; '));
    const doc = host.ownerDocument;
    styleOnce(doc);
    const saved = { position: host.style.position };
    const setVar = (k, v) => host.style.setProperty(k, v);
    setVar('--line-plate', 'var(--surface-color,var(--background-color))');
    setVar('--line-hi', 'var(--text-color)');
    setVar('--line-edge', 'color-mix(in srgb,var(--text-color) 80%,var(--surface-color,var(--background-color)))');
    setVar('--line-mid', 'color-mix(in srgb,var(--text-color) 52%,var(--surface-color,var(--background-color)))');
    setVar('--line-lo', 'color-mix(in srgb,var(--text-color) 34%,var(--surface-color,var(--background-color)))');
    if (!host.style.position) host.style.position = 'relative';
    const over = doc.createElement('div');
    over.className = 'sd-over';
    host.appendChild(over);

    let D = data, key = JSON.stringify(data), plan, sc, input, ro, home0 = { az: 14, el: 40 };
    let sel = null, hov = null, camKeep = null;
    const LIMITS = { az: [-52, 52], el: [20, 62] };
    const VIEWS = { '3/4': null, Front: { az: 0, el: 10 }, Back: { az: 180, el: 10 }, Left: { az: -90, el: 10 }, Right: { az: 90, el: 10 }, Top: { az: 0, el: 88 }, Bottom: { az: 0, el: -88 } };
    // what the person has asked for besides turning: kept across a rebuild of the drawing
    const ctl = { view: '3/4', wide: false, inside: false, cut: { on: false, axis: 1, at: 0.5, flip: false }, apart: 0, spin: false, play: false };
    const tell = () => on.state && on.state(snapshot());
    const snapshot = () => ({ view: ctl.view, inside: ctl.inside, cut: { ...ctl.cut }, apart: ctl.apart, spin: ctl.spin, play: ctl.play, calm: !!reduced() });
    const live = [], acting = new Set(), pucks = [];
    let walk = null, fed = 0;
    const fill = () => host.hasAttribute('data-fill') || !!host.style.height;
    const size = () => {
      const w = Math.max(240, host.clientWidth || 640);
      return [w, fill() && host.clientHeight > 80 ? host.clientHeight : Math.round(w < 520 ? w * 1.14 : w * 0.625)];
    };
    function pickHome(b, w, h) {
      let best = null;
      const m = w < 520 ? 0.9 : 0.9;
      const narrow = w < 520;
      for (const az of narrow ? [10, 22, 34, 44, 50] : [6, 10, 14, 18, 22]) for (const el of [34, 40, 46, 52, 58]) {
        const c = Math.cos(az * Math.PI / 180), s = Math.sin(az * Math.PI / 180), k = Math.sin(el * Math.PI / 180), zf = Math.cos(el * Math.PI / 180);
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) {
          const X = c * x - s * y, Y = k * s * x + k * c * y - zf * z;
          x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
        }
        const score = Math.min(w * m / (x1 - x0), h * m / (y1 - y0)) * (1 - (narrow ? 0.002 : 0.014) * az);
        if (!best || score > best.score) best = { az, el, score };
      }
      return best;
    }
    const reduced = () => HL.reducedMotion && HL.reducedMotion();
    const dur = (ms) => (reduced() ? 1 : ms);

    const textOf = (it) => {
      const bits = [it.label];
      if (it.when) bits.unshift(String(it.when));
      if (it.text) bits.push(it.text);
      const head = it.when ? `${it.when} · ${it.label}` : it.text ? `${it.label} · ${it.text}` : it.label;
      return head + (it.note ? ' — ' + it.note : '') + (it.state ? ` (${it.state})` : '');
    };
    const payload = (it) => ({ id: it.id, label: it.label, note: it.note, state: it.state });

    function build() {
      plan = LAYOUTS[D.kind](D);
      plan.lift = Math.max(0, ...plan.items.map((it) => it.apart || 0));
      const [w, h] = size();
      const b = plan.bounds, span = Math.max(b[3] - b[0], b[4] - b[1]);
      home0 = pickHome(b, w, h);
      const SNAPS = [home0, { az: -home0.az, el: home0.el }, { az: 45, el: 35.26 }, { az: -45, el: 35.26 }, { az: 20, el: 56 }];
      sc = S.scene(host, {
        w, h, az: camKeep ? camKeep.az : home0.az, el: camKeep ? camKeep.el : home0.el, scale: 1.4,
        limits: { az: LIMITS.az, el: LIMITS.el, zoom: [0.55, 6], pan: span * 0.7 },
        snap: SNAPS, snapWithin: 9, label: `${D.kind} diagram`,
      });
      const root = sc.node(null);
      for (const it of plan.items) it.node = sc.node(root);
      const add = (node, p) => {
        const g = S.box(p.box[0], p.box[1], p.box[2], p.box[3], p.box[4], p.box[5], { r: p.r, b: p.b });
        for (const m of p.marks || []) S.mark(g, m.face, m.pts, { closed: m.closed, tint: m.tint, tone: m.tone });
        const part = sc.add(node, g, { id: p.id, tone: p.tone, free: !!p.free, bg: !!p.bg });
        return part;
      };
      for (const p of plan.solids) add(root, p);
      plan.items.forEach((it, i) => {
        it.lid = it.hinge ? sc.node(it.node, { pivot: it.hinge }) : null;
        it.parts = it.parts.map((p) => add(p.lid ? it.lid : it.node, p));
        const bx = it.box;
        it.hit = sc.hit(it.node, [bx[0], bx[1], bx[2]], [bx[3], bx[4], bx[5] + 1], { i, at: [(bx[0] + bx[3]) / 2, (bx[1] + bx[4]) / 2, (bx[2] + bx[5]) / 2] });
        it.base = it.parts.map((p) => p.tones && [...p.tones][0]);
      });
      // labels
      for (const l of live) l.el.remove();
      live.length = 0;
      for (const l of plan.labels) {
        const el = doc.createElement('div');
        el.className = 'sd-l';
        el.textContent = l.text;
        if (l.t) el.dataset.t = l.t === 'value' ? '' : l.t;
        over.appendChild(el);
        live.push({ ...l, el, cap: -1, w: 0, h: 0 });
      }
      const wr = sc.render;
      sc.render = (n, f) => { wr(n, f); placeLabels(); };
      input = S.input(host, sc, { touch: 'map',
        wheel: 'focus', hover, click, home, key: (e) => { if (e.key === 'Escape') select(null); },
        filter: (hh) => !!hh,
      });
      fit(true);
      applySel();
      restore();
      sc.render(clock());
    }

    // the drawing's box with the parts as far apart as they are now
    const roomPts = () => {
      const b = plan.bounds.slice();
      b[5] += plan.lift * ctl.apart;
      const pts = [];
      for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) pts.push([x, y, z]);
      return pts;
    };
    function fit(snap) { sc.fit(roomPts(), clock(), { margin: w9(), dur: snap || reduced() ? 1 : 700, max: 5 }); }
    const w9 = () => (sc.w < 520 ? 0.9 : 0.86);

    // ---- tones
    function applySel() {
      plan.items.forEach((it, i) => {
        const isSel = chosen(i), isHov = hov === i && sel !== i;
        it.parts.forEach((p, k) => {
          const base = it.base[k];
          p.setTone('dim', !isSel && (base === 'dim' || (sel != null && base !== 'ok' && base !== 'warn')));
          p.setTone('hi', isHov);
          p.setTone('pri', isSel);
          if (base === 'ok' || base === 'warn') { p.setTone(base, !isSel); }
        });
      });
      sc.wake();
    }
    // ---- motion: what is chosen opens, and pucks travel the links
    const LIFT = 7, OPEN = 1.2, PACE = 62, EVERY = 1500, STAY = 1150;
    const chosen = (i) => sel === i || acting.has(i);
    const heightOf = (it, i) => (it.apart || 0) * ctl.apart + (walk && it.grow ? (it.wave <= walk.at ? 0 : -it.grow) : chosen(i) && !it.slide ? LIFT : 0);
    function slideNode() {
      const now = clock();
      plan.items.forEach((it, i) => {
        const on_ = chosen(i);
        if (it.slide) it.node.go('y', on_ ? it.slide[1] : 0, now, { dur: dur(520) });
        it.node.go('z', heightOf(it, i), now, { dur: dur(520) });
        if (it.lid) it.lid.go('tilt', on_ ? OPEN : 0, now, { dur: dur(on_ ? 900 : 520), delay: on_ && !reduced() ? 140 : 0 });
      });
      mover.wake();
    }
    function send(route) {
      const at = [0];
      route.pts.forEach((p, k) => { if (k) at.push(at[k - 1] + Math.hypot(...p.map((v, a) => v - route.pts[k - 1][a]))); });
      const node = sc.node(null, { pos: route.pts[0] });
      const puck = S.cyl(0, 0, 3.2, 0.05, 3, { n: 18, b: 0.5 });
      S.mark(puck, '+z', Array.from({ length: 14 }, (_, k) => [2.3 * Math.cos(k * Math.PI / 7), 2.3 * Math.sin(k * Math.PI / 7)]), { closed: true, tint: 'n3' });
      sc.add(node, puck, { id: 'puck', tone: 'pri', free: true });
      pucks.push({ node, pts: route.pts, at, gone: 0 });
      return at[at.length - 1] / PACE * 1000;
    }
    const clearPucks = () => { for (const p of pucks.splice(0)) sc.drop(p.node); };
    // Runs while something travels or a walk is on; a chosen block's links are fed one puck after another.
    const mover = HL.register(host, (dt, now) => {
      if (!sc || reduced()) return false;
      for (const p of pucks.slice()) {
        p.gone += Math.min(dt, 0.05) * PACE;
        let k = 1;
        while (k < p.at.length - 1 && p.gone > p.at[k]) k++;
        const f = clamp((p.gone - p.at[k - 1]) / ((p.at[k] - p.at[k - 1]) || 1), 0, 1), a = p.pts[k - 1], b = p.pts[k];
        ['x', 'y', 'z'].forEach((c, n) => p.node.set(c, a[n] + (b[n] - a[n]) * f));
        if (p.gone >= p.at[p.at.length - 1]) { sc.drop(p.node); pucks.splice(pucks.indexOf(p), 1); }
      }
      if (walk && now >= walk.next) step(now);
      const mine = sel != null && !walk ? (plan.routes || []).filter((r) => r.from === sel || r.to === sel) : [];
      if (mine.length && now >= fed) { mine.forEach(send); fed = now + EVERY; }
      return pucks.length > 0 || !!walk || mine.length > 0;
    });
    // The walk: each rank in turn opens, then sends its pucks on to the next.
    function step(now) {
      const w = walk;
      if (w.sending) {
        w.sending = false; acting.clear(); w.at++;
        const last = Math.max(...plan.items.map((it) => it.wave));
        while (w.at <= last && !plan.items.some((it) => it.wave === w.at)) w.at++;
        if (w.at > last) { setPlay(false); return; }
        open(now);
        return;
      }
      const out = (plan.routes || []).filter((r) => plan.items[r.from].wave === w.at);
      w.sending = true;
      w.next = now + (out.length ? Math.max(...out.map(send)) : 60);
    }
    function open(now) {
      plan.items.forEach((it, i) => {
        if (it.wave === walk.at) acting.add(i);
      });
      walk.next = now + (plan.items.some((it) => it.grow) ? 760 : STAY);
      slideNode(); applySel(); placeLabels();
      const first = plan.items[[...acting][0]];
      on.step && on.step(first ? payload(first) : null);
    }
    function setPlay(onNow) {
      if (reduced()) onNow = false;
      if (!!onNow === ctl.play) return;
      ctl.play = !!onNow;
      acting.clear(); clearPucks(); walk = null;
      if (ctl.play) {
        if (sel != null) { sel = null; on.pick && on.pick(null); }
        walk = { at: Math.min(...plan.items.map((it) => it.wave)), sending: false, next: 0 };
        // Columns start under the floor and grow to their true height.
        for (const it of plan.items) if (it.grow) { it.node.set('z', -it.grow); it.parts.forEach((p) => { p.clip = { N: [0, 0, 1], d: 0 }; }); }
        open(clock());
      } else {
        for (const it of plan.items) if (it.grow) { it.node.set('z', heightOf(it, -1)); it.parts.forEach((p) => { p.clip = null; }); }
        slideNode(); applySel(); placeLabels(); on.step && on.step(null); }
      tell();
    }
    function readNow() { on.read && on.read(hov != null ? textOf(plan.items[hov]) : sel != null ? textOf(plan.items[sel]) : ''); }
    function hover(h) {
      hov = h ? h.data.i : null;
      applySel(); readNow(); placeLabels();
    }
    function select(id) {
      const i = id == null ? -1 : plan.items.findIndex((it) => it.id === String(id));
      const next = i < 0 ? null : i;
      if (ctl.play) setPlay(false);
      if (next === sel) return;
      sel = next; fed = 0; clearPucks();
      slideNode(); applySel(); readNow(); placeLabels();
      on.pick && on.pick(sel == null ? null : payload(plan.items[sel]));
    }
    function click(h) { select(h ? plan.items[h.data.i].id : null); }
    function home() { const now = clock(); home0 = pickHome(plan.bounds, sc.w, sc.h); sc.look({ az: home0.az, el: home0.el }, now, { dur: dur(700) }); fit(false); }
    const moved = () => { const c = sc.cam; return Math.abs(c.zoom.t - 1) > 1e-3 || Math.abs(c.px.t) > 1e-3 || Math.abs(c.py.t) > 1e-3 || Math.abs(c.raw.az - home0.az) > 0.5 || Math.abs(c.raw.el - home0.el) > 0.5; };

    // ---- views, inside lines, cut, take apart and a slow turn
    const widen = () => { if (ctl.wide) return; ctl.wide = true; sc.limits.az = null; sc.limits.el = [-88, 88]; };
    const narrow = () => { if (!ctl.wide) return; ctl.wide = false; sc.limits.az = LIMITS.az; sc.limits.el = LIMITS.el; };
    function setView(name) {
      if (!(name in VIEWS)) return;
      ctl.view = name;
      const v = VIEWS[name];
      if (!v) { narrow(); home(); } else {
        widen();
        const turns = Math.round((sc.cam.raw.az - v.az) / 360) * 360;
        sc.look({ az: v.az + turns, el: v.el }, clock(), { dur: dur(700) });
        fit(false);
      }
      tell();
    }
    function setInside(onNow) { ctl.inside = !!onNow; sc.inside(ctl.inside); tell(); }
    function applyCut() {
      const c = ctl.cut;
      if (!c.on) { sc.section(null); return; }
      const b = plan.bounds.slice(), k = c.axis;
      b[5] += plan.lift * ctl.apart;
      const lo = b[k], hi = b[k + 3], pad = (hi - lo) * 0.03, pos = lo - pad + (hi - lo + 2 * pad) * c.at, N = [0, 0, 0];
      N[k] = c.flip ? 1 : -1;
      sc.section({ N, d: c.flip ? pos : -pos, hatch: Math.max(b[3] - b[0], b[4] - b[1]) / 44 });
    }
    function setCut(next) {
      Object.assign(ctl.cut, next);
      applyCut(); tell();
    }
    function setApart(v, glide) {
      ctl.apart = clamp(v, 0, 1);
      const now = clock();
      plan.items.forEach((it, i) => {
        const z = heightOf(it, i);
        if (glide) it.node.go('z', z, now, { dur: dur(850) }); else it.node.set('z', z);
      });
      applyCut(); if (glide) fit(false);
      sc.wake(); tell();
    }
    const spinner = HL.register(host, (dt, now) => {
      if (!ctl.spin || !sc) return false;
      sc.look({ az: sc.cam.raw.az + 7 * dt }, now, true);
      return true;
    });
    function setSpin(onNow) {
      if (onNow && reduced()) onNow = false;
      ctl.spin = !!onNow;
      if (ctl.spin) { widen(); spinner.wake(); }
      tell();
    }
    const grab = () => { if (ctl.spin) setSpin(false); };
    for (const ev of ['pointerdown', 'wheel', 'keydown', 'touchstart']) host.addEventListener(ev, grab, { capture: true, passive: true });
    function restore() {
      if (ctl.wide) { ctl.wide = false; widen(); }
      sc.inside(ctl.inside);
      setApart(ctl.apart, false);
      applyCut();
      if (ctl.spin) spinner.wake();
    }

    // ---- labels: projected from the scene, never overlapping, the farther one hidden
    function placeLabels() {
      if (!sc || !live.length) return;
      const cn = sc.camNow(), W = sc.w, H = sc.h, ppu = cn.S;
      const k = host.clientWidth && sc.w ? host.clientWidth / sc.w : 1;
      const rects = [], order = [];
      for (const l of live) {
        const gone = l.item != null && plan.items[l.item].parts.every((p) => !p.vis);
        l.skip = gone || (cn.k < 0 && l.item !== sel && l.item !== hov) || (!!l.only && !(l.only.includes(sel) || l.only.includes(hov)));
        if (l.skip) { l.el.setAttribute('data-hide', ''); continue; }
        const it = l.item != null ? plan.items[l.item] : null;
        const nd = it && it.node ? it.node.cur : null;
        const p = sc.project([l.p[0] + (nd ? nd.x : 0), l.p[1] + (nd ? nd.y : 0), l.p[2] + (nd ? nd.z : 0)]);
        l.sx = p[0] * k; l.sy = p[1] * k;
        l.forced = l.item != null && (l.item === sel || l.item === hov);
        const cap = l.forced ? 9999 : Math.round(clamp(l.capU ? l.capU * ppu * k : l.capPx || 140, 36, 220));
        if (cap !== l.cap) { l.cap = cap; l.el.style.maxWidth = cap + 'px'; l.el.toggleAttribute('data-on', !!l.forced); l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
        else if (l.forced !== l.wasForced) { l.el.toggleAttribute('data-on', !!l.forced); l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
        l.wasForced = l.forced;
        order.push(l);
      }
      order.sort((a, b) => (b.forced - a.forced) || (a.prio - b.prio) || (b.sy - a.sy));
      const vw = W * k, vh = H * k;
      for (const l of order) {
        let x = l.sx, y = l.sy;
        if (l.align === 'below') { x -= l.w / 2; y += 3 + (l.dy || 0); }
        else if (l.align === 'above') { x -= l.w / 2; y -= l.h + 3; }
        else if (l.align === 'right') { x += 5; y -= l.h / 2; }
        else { x -= l.w + 4; y -= l.h / 2; }
        x = clamp(x, 2, Math.max(2, vw - l.w - 2)); y = clamp(y, 2, Math.max(2, vh - l.h - 2));
        let hide = false;
        if (!l.forced) for (const r of rects) if (x < r[2] + 2 && x + l.w > r[0] - 2 && y < r[3] + 1 && y + l.h > r[1] - 1) { hide = true; break; }
        l.el.toggleAttribute('data-hide', hide);
        if (!hide) rects.push([x, y, x + l.w, y + l.h]);
        const t = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
        if (l.tf !== t) { l.tf = t; l.el.style.transform = t; }
      }
    }

    // ---- size
    ro = new ResizeObserver(() => {
      if (!sc) return;
      const [w, h] = size();
      if (w !== sc.w || h !== sc.h) {
        const still = !moved();
        sc.resize(w, h);
        if (still) { home0 = pickHome(plan.bounds, w, h); sc.look({ az: home0.az, el: home0.el }, clock(), true); fit(true); }
        sc.render(clock());
      }
    });
    ro.observe(host);

    build();

    function teardown() {
      walk = null; ctl.play = false; acting.clear(); pucks.length = 0;
      camKeep = sc.cam.raw ? { az: sc.cam.raw.az, el: sc.cam.raw.el } : null;
      sc.destroy(); input = null; sc = null;
    }

    return {
      update(next) {
        const k2 = JSON.stringify(next);
        if (k2 === key) return;
        const bad2 = check(next);
        if (bad2.length) throw new Error('diagram: ' + bad2.join('; '));
        const keepId = sel != null ? plan.items[sel].id : null;
        const was = new Map(plan.items.map((it) => [String(it.id), textOf(it)])), old = sc.cam, held = { zoom: old.zoom.t, px: old.px.t, py: old.py.t };
        D = next; key = k2; sel = null; hov = null;
        teardown(); build();
        for (const k of Object.keys(held)) sc.cam[k].x = sc.cam[k].t = held[k];
        for (const l of live) if (l.item != null && was.get(String(plan.items[l.item].id)) !== textOf(plan.items[l.item])) l.el.dataset.fresh = '';
        sc.render(clock());
        if (keepId != null) { const i = plan.items.findIndex((it) => it.id === keepId); if (i >= 0) { sel = i; slideNode(); applySel(); readNow(); } else on.pick && on.pick(null); }
      },
      destroy() {
        ro.disconnect();
        spinner.unregister(); mover.unregister();
        for (const ev of ['pointerdown', 'wheel', 'keydown', 'touchstart']) host.removeEventListener(ev, grab, { capture: true });
        if (sc) sc.destroy();
        over.remove();
        for (const v of ['--line-plate', '--line-hi', '--line-edge', '--line-mid', '--line-lo']) host.style.removeProperty(v);
        host.style.position = saved.position;
        if (!host.getAttribute('style')) host.removeAttribute('style');
        sc = null; plan = null; live.length = 0;
      },
      home() { ctl.view = '3/4'; narrow(); home(); tell(); },
      zoom(by) { sc.zoomAt(by, sc.w / 2, sc.h / 2); },
      controls: {
        views: Object.keys(VIEWS), view: setView, inside: setInside, cut: setCut, apart: setApart, spin: setSpin, play: setPlay,
        // Take apart at a glide, or stepped by a slider (glide false)
        state: snapshot,
      },
      select,
      anchors() {
        return plan.items.map((it) => {
          const bx = it.box, nd = it.node.cur, p = sc.project([(bx[0] + bx[3]) / 2 + nd.x, (bx[1] + bx[4]) / 2 + nd.y, bx[5] + nd.z]);
          return { id: it.id, label: it.label, x: p[0], y: p[1] };
        });
      },
      scene: () => sc,
      targets() { return plan.items.map((it, i) => { const c = sc.hitCenter(it.hit); return { kind: 'item', index: i, x: c[0], y: c[1] }; }); },
      stats() { return { solids: sc.parts.length, ms: sc.msMax, avg: sc.msSum / (sc.frames || 1) }; },
    };
  }

  return { mount, KINDS, check };
}
