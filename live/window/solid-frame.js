// In a diagram's own page: when the drawing carries its data (<script type="application/json" class="sc-solid">), it is
// drawn again as solid lines that turn, pan and zoom. The flat drawing stays behind it, for the chat and for a fault here.
(function () {
  var flat = document.getElementById('sc-d'), notes = document.getElementById('sc-n'), from = flat.querySelector('script.sc-solid');
  var tell = function (now, why, many) { parent.postMessage({ solid: now, why: why || '', many: many || 0 }, '*'); };
  if (!from) return;
  var data, kit = SolidDiagrams(SolidEngine, SolidKit(SolidEngine));
  try { data = JSON.parse(from.textContent); } catch (no) { return tell('no', 'its data could not be read'); }
  // Words changed in the flat drawing are changed here too.
  var words = (JSON.parse(document.getElementById('sc-e').textContent || '{}').words) || [];
  var renamed = function (one) {
    if (typeof one === 'string') { var w = words.find(function (each) { return each.from.trim() === one.trim(); }); return w ? w.to.trim() : one; }
    if (Array.isArray(one)) return one.map(renamed);
    if (one && typeof one === 'object') return Object.fromEntries(Object.entries(one).map(function (e) { return [e[0], /^(id|from|to|kind|state)$/.test(e[0]) ? e[1] : renamed(e[1])]; }));
    return one;
  };
  // A data point is written {{name}}, or {{name|what it was when drawn}}. A field that is nothing else takes the value itself.
  var STATES = ['design', 'ready', 'building', 'testing', 'waiting', 'done'], POINT = /\{\{\s*([\w.-]+)\s*(?:\|([^{}]*))?\}\}/g;
  var filled = function (one, field) {
    if (Array.isArray(one)) return one.map(function (each) { return filled(each); });
    if (one && typeof one === 'object') return Object.fromEntries(Object.entries(one).map(function (e) { return [e[0], filled(e[1], e[0])]; }).filter(function (e) { return e[1] !== undefined; }));
    if (typeof one !== 'string' || !/\{\{/.test(one)) return one;
    var now = one.replace(POINT, function (all, name, was) { var key = name.toLowerCase(); return Object.hasOwn(scPoints, key) ? String(scPoints[key]) : was === undefined ? '–' : was.trim(); });
    if (field === 'value') { var n = Number(now); return Number.isFinite(n) && n > 0 ? n : 0; }
    if (field === 'state') { now = now.trim().toLowerCase(); return STATES.indexOf(now) < 0 ? undefined : now; }
    return now.slice(0, 240);
  };
  var asDrawn = renamed(data), held = false, late = false;
  data = filled(asDrawn);
  var follow = function () {
    if (held) { late = true; return; }
    late = false;
    var next = filled(asDrawn);
    if (JSON.stringify(next) === JSON.stringify(data) || kit.check(next).length) return;
    data = next;
    if (drawn) drawn.update(data);
  };
  addEventListener('sc-points', follow);
  addEventListener('pointerdown', function () { held = true; }, true);
  ['pointerup', 'pointercancel'].forEach(function (name) { addEventListener(name, function () { held = false; if (late) setTimeout(follow, 400); }, true); });
  var faults = kit.check(data);
  if (faults.length) return tell('no', faults[0]);

  var el = function (tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') n.textContent = attrs[k]; else if (k === 'html') n.innerHTML = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  };
  var svg = function (paths) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>'; };
  var CUBE = '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/>', EDGES = '<path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>';
  var ICON = {
    views: svg(CUBE + EDGES),
    inside: svg(CUBE + '<path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" stroke-dasharray="2 2.2"/>'),
    cut: svg('<path d="M5 8l7-4 7 4v8l-7 4-7-4z"/><path d="M3 12.5l9-4 9 4-9 4z" fill="currentColor" fill-opacity=".28"/>'),
    apart: svg('<path d="M4 7l8-4 8 4-8 4z"/><path d="M4 12l8 4 8-4"/><path d="M4 17l8 4 8-4"/>'),
    turn: svg('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>'),
    play: svg('<path d="M8 5.5v13l10.5-6.5z"/>'),
    stop: svg('<path d="M7 7h10v10H7z"/>'),
    more: svg('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>')
  };

  var room = el('div', { class: 'sc-room' }), host = el('div', { class: 'sc-host' }), tools = el('div', { class: 'sc-tools' }), panel = el('div', { class: 'sc-panel', hidden: '' }), said = el('div', { class: 'sc-said' });
  room.append(host, tools, panel, said);
  var drawn = null, high = 560, open = '', last = {};
  var button = function (name, title, run, parent) {
    var b = el('button', { type: 'button', title: title, 'aria-label': title, html: name.charAt(0) === '<' ? name : '<i class="ti ti-' + name + '"></i>' });
    b.onclick = run; (parent || tools).append(b); return b;
  };
  var chip = function (text, run, parent) { var b = el('button', { type: 'button', class: 'sc-chip', text: text, 'aria-pressed': 'false' }); b.onclick = run; parent.append(b); return b; };
  var c = function () { return drawn && drawn.controls; };

  var bPlay = button(ICON.play, 'Play', function () { c().play(!last.play); });
  button('home', 'Whole diagram', function () { drawn.home(); });
  button('plus', 'Closer', function () { drawn.zoom(1.3); });
  button('minus', 'Farther', function () { drawn.zoom(1 / 1.3); });
  var bViews = button(ICON.views, 'Views', function () { toggle('views'); });
  var bApart = button(ICON.apart, 'Take apart', function () { c().apart(last.apart > 0.5 ? 0 : 1, true); });
  var bMore = button(ICON.more, 'More', function () { toggle('more'); });
  [bPlay, bViews, bApart, bMore].forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
  bViews.setAttribute('aria-expanded', 'false'); bMore.setAttribute('aria-expanded', 'false');

  // The panel sits under the drawing, never over it.
  var viewsBox = el('div', { class: 'sc-row', role: 'group', 'aria-label': 'Views' }), moreBox = el('div', { class: 'sc-more' });
  var viewChips = {};
  ['3/4', 'Front', 'Back', 'Left', 'Right', 'Top', 'Bottom'].forEach(function (name) { viewChips[name] = chip(name, function () { c().view(name); }, viewsBox); });
  var turnRow = el('div', { class: 'sc-row' }), cTurn = chip('Turn', function () { c().spin(!last.spin); }, turnRow), cInside = chip('Inside lines', function () { c().inside(!last.inside); }, turnRow), cCut = chip('Cut', function () { c().cut({ on: !(last.cut && last.cut.on) }); }, turnRow);
  cTurn.title = 'Turn slowly; it stops when you take hold'; cInside.title = 'Inside lines: edges behind or inside parts, dashed'; cCut.title = 'Cut: a plane through the diagram';
  var cutRow = el('div', { class: 'sc-row sc-cutrow' }), axes = {};
  ['X', 'Y', 'Z'].forEach(function (a, i) { axes[i] = chip(a, function () { c().cut({ axis: i, on: true }); }, cutRow); axes[i].setAttribute('aria-label', 'Cut across ' + a); });
  var cutAt = el('input', { type: 'range', min: '0', max: '1000', value: '500', 'aria-label': 'Where the cut is' });
  cutAt.oninput = function () { c().cut({ at: Number(cutAt.value) / 1000, on: true }); };
  var cFlip = chip('Flip', function () { c().cut({ flip: !(last.cut && last.cut.flip) }); }, cutRow);
  cutRow.insertBefore(cutAt, cFlip);
  var apartRow = el('div', { class: 'sc-row sc-apartrow' }), apartAt = el('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'How far apart' });
  apartAt.oninput = function () { c().apart(Number(apartAt.value) / 1000, false); };
  apartAt.onchange = function () { c().apart(Number(apartAt.value) / 1000, true); };
  apartRow.append(el('span', { class: 'sc-lab', text: 'Apart' }), apartAt);
  moreBox.append(turnRow, cutRow, apartRow);

  var settle = function () {
    var h = open ? Math.ceil(panel.getBoundingClientRect().height) : 0;
    host.style.height = Math.max(240, high - h) + 'px';
  };
  var toggle = function (what) {
    open = open === what ? '' : what;
    panel.hidden = !open;
    panel.replaceChildren(open === 'views' ? viewsBox : open === 'more' ? moreBox : '');
    bViews.setAttribute('aria-expanded', String(open === 'views')); bMore.setAttribute('aria-expanded', String(open === 'more'));
    bViews.setAttribute('aria-pressed', String(open === 'views')); bMore.setAttribute('aria-pressed', String(open === 'more'));
    settle();
  };
  var sync = function (st) {
    last = st;
    Object.keys(viewChips).forEach(function (k) { viewChips[k].setAttribute('aria-pressed', String(st.view === k)); });
    cTurn.setAttribute('aria-pressed', String(st.spin)); cInside.setAttribute('aria-pressed', String(st.inside)); cCut.setAttribute('aria-pressed', String(st.cut.on));
    cTurn.disabled = st.calm; if (st.calm) cTurn.title = 'Turning slowly is off while your system asks for less motion';
    bPlay.disabled = st.calm; bPlay.innerHTML = st.play ? ICON.stop : ICON.play; bPlay.setAttribute('aria-pressed', String(st.play));
    bPlay.title = st.calm ? 'Play is off while your system asks for less motion' : st.play ? 'Stop' : 'Play: walk through it in order'; bPlay.setAttribute('aria-label', st.play ? 'Stop' : 'Play');
    [0, 1, 2].forEach(function (i) { axes[i].setAttribute('aria-pressed', String(st.cut.on && st.cut.axis === i)); });
    cFlip.setAttribute('aria-pressed', String(st.cut.on && st.cut.flip));
    cutRow.hidden = !st.cut.on;
    bApart.setAttribute('aria-pressed', String(st.apart > 0.5));
    if (document.activeElement !== apartAt) apartAt.value = String(Math.round(st.apart * 1000));
    if (open) settle();
  };

  var HOW = 'Drag to move, right drag or Shift to turn, wheel to zoom. Press a part to open and read it, or Play to walk through it. Views, Take apart, Cut and the rest are in the row above.';
  var show = function (one) {
    said.replaceChildren();
    if (!one) { said.textContent = HOW; return; }
    var name = document.createElement('b'); name.textContent = one.label; said.append(name);
    if (one.state) said.append(' ' + one.state.charAt(0).toUpperCase() + one.state.slice(1) + '.');
    if (one.note) said.append(' ' + one.note);
  };
  var turn = function (on, tall) {
    if (tall) high = Math.max(320, Math.min(1400, Number(tall) || 0));
    flat.style.display = notes.style.display = on ? 'none' : '';
    if (on && !drawn) { document.body.insertBefore(room, flat); show(null); settle(); drawn = kit.mount(host, data, { pick: show, step: show, read: function () {}, state: sync }); sync(drawn.controls.state()); }
    if (!on && drawn) { drawn.destroy(); drawn = null; host.replaceChildren(); room.remove(); open = ''; panel.hidden = true; }
    if (on && drawn) settle();
    tell(on ? 'on' : 'off');
  };
  addEventListener('message', function (e) { if (e.source === parent && e.data && 'solid' in e.data) turn(!!e.data.solid, e.data.high); });
  tell('ready', '', data.items ? data.items.length : (from.textContent.match(/"label"/g) || []).length);
})();
