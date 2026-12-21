const RAMPS = {
  purple: ['#EEEDFE', '#534AB7', '#3C3489', '#CECBF6'],
  teal: ['#E1F5EE', '#0F6E56', '#085041', '#9FE1CB'],
  coral: ['#FAECE7', '#993C1D', '#712B13', '#F5C4B3'],
  pink: ['#FBEAF0', '#993556', '#72243E', '#F4C0D1'],
  gray: ['#EFEFEF', '#5E5E5E', '#444444', '#D1D1D1'],
  blue: ['#E6F1FB', '#185FA5', '#0C447C', '#B5D4F4'],
  green: ['#EAF3DE', '#3B6D11', '#27500A', '#C0DD97'],
  amber: ['#FAEEDA', '#854F0B', '#633806', '#FAC775'],
  red: ['#FCEBEB', '#A32D2D', '#791F1F', '#F7C1C1'],
}
// The shades behind a drawing's c-* classes, light or dark.
export const ramps = mode =>
  Object.entries(RAMPS)
    .map(([name, [pale, mid, deep, soft]]) => {
      const [fill, line, strong, weak] = mode === 'dark' ? [deep, soft, soft, soft] : [pale, mid, deep, mid]
      const shapes = ['rect', 'circle', 'ellipse'].map(tag => `.c-${name}>${tag},${tag}.c-${name}`).join()

      return `${shapes}{fill:${fill};stroke:${line}}.c-${name}>.th,.c-${name}>.t{fill:${strong}}.c-${name}>.ts{fill:${weak}}`
    })
    .join('')

// What runs inside each kept drawing: it puts the person's changes back on top of the drawing every time it draws, and in
// edit mode lets them drag a piece, change words, add text and take pieces out. Changes are kept apart from the
// drawing's own code, so the original is always underneath.
export const HAND = `var SC_RAMPS = ${JSON.stringify({ light: ramps('light'), dark: ramps('dark') })};` + String.raw`(function () {
  var root = document.getElementById('sc-d'), layer = document.getElementById('sc-n');
  var E = Object.assign({ words: [], notes: [], moves: {}, gone: [], ends: {} }, JSON.parse(document.getElementById('sc-e').textContent || '{}'));
  var editing = false, sel = null, drag = null, box = null, SVGNS = 'http://www.w3.org/2000/svg';
  var isSvg = function (el) { return el.namespaceURI === SVGNS && el.tagName !== 'svg'; };
  var path = function (el) { var p = []; while (el && el !== root) { p.unshift([].indexOf.call(el.parentNode.children, el)); el = el.parentNode; } return el ? p.join('.') : null; };
  var at = function (p) { return p === '' ? root : String(p).split('.').reduce(function (el, i) { return el && el.children[i]; }, root); };
  var isCredit = function (node) { return /^(Scaffolding Components\s*·?|scaffolding\.one)$/.test(node.nodeValue.trim()); };

  // The piece a thing belongs to: in an SVG its group, elsewhere the nearest card, row, button or badge.
  var piece = function (el) {
    if (isSvg(el)) { var g = el.tagName === 'tspan' ? el.closest('text') : el; var up = g.closest('g'); return up && root.contains(up) ? up : g; }
    for (var a = el; a && a !== root; a = a.parentElement) {
      if (isSvg(a)) return piece(a);
      var s = getComputedStyle(a), r = a.getBoundingClientRect();
      if (r.width > root.clientWidth * 0.94 && a !== el) break;
      if (a.matches('button,tr,li,.sc-card,.sc-btn,.sc-badge') || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || (parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0)) return a;
    }
    return el;
  };

  var words = function () {
    var list = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = walk.nextNode())) {
      var el = n.parentElement;
      if (!n.nodeValue.trim() || el.closest('script,style,title,desc,.sr-only') || isCredit(n) || !el.getClientRects().length) continue;
      list.push({ p: path(el), i: [].indexOf.call(el.childNodes, n), t: n.nodeValue.trim(), g: path(piece(el)) });
    }
    return list;
  };

  var drawNotes = function () {
    layer.replaceChildren.apply(layer, E.notes.map(function (note, i) {
      var d = document.createElement('div');
      d.className = 'sc-note'; d.dataset.note = i; d.textContent = note.t; d.style.left = note.x + 'px'; d.style.top = note.y + 'px';
      return d;
    }));
  };
  var watch = new MutationObserver(function () { put(); });
  var put = function () {
    watch.disconnect();
    E.words.forEach(function (w) {
      var el = at(w.p), n = el && el.childNodes[w.i];
      if (n && n.nodeType === 3 && n.nodeValue.trim() === w.from) n.nodeValue = n.nodeValue.replace(w.from, function () { return w.to; });
    });
    Object.keys(E.moves).forEach(function (p) { var el = at(p); if (el && el.style) el.style.translate = E.moves[p][0] + 'px ' + E.moves[p][1] + 'px'; });
    Object.keys(E.ends).forEach(function (p) { var el = at(p); if (el) ['x1', 'y1', 'x2', 'y2'].forEach(function (k, i) { el.setAttribute(k, E.ends[p][i]); }); });
    E.gone.forEach(function (p) { var el = at(p); if (el && el.style) el.style.display = 'none'; });
    drawNotes();
    watch.observe(root, { childList: true, subtree: true });
    tell();
  };
  var tell = function () {
    var h = Math.ceil(Math.max.apply(null, [document.body.getBoundingClientRect().height].concat([].map.call(layer.children, function (n) { return n.offsetTop + n.offsetHeight + 12; }))));
    document.title = 'h:' + h;
    // The page around it gives it its whole height, so it never needs a scrollbar of its own.
    if (parent !== window) document.documentElement.style.overflow = h < 2390 ? 'hidden' : '';
    parent.postMessage({ height: h }, '*');
  };
  var save = function () { tell(); parent.postMessage({ edits: JSON.parse(JSON.stringify(E)) }, '*'); };

  var mark = function () {
    if (box) box.remove();
    box = null;
    if (!sel || !editing) return;
    var r = sel.getBoundingClientRect();
    box = document.createElement('div');
    box.className = 'sc-sel';
    box.style.cssText = 'left:' + (r.left + scrollX - 4) + 'px;top:' + (r.top + scrollY - 4) + 'px;width:' + (r.width + 8) + 'px;height:' + (r.height + 8) + 'px';
    var bar = document.createElement('div');
    bar.className = 'sc-bar2';
    if (r.top < 40) bar.style.top = r.height + 14 + 'px';
    if (r.left > root.clientWidth / 2) { bar.style.left = 'auto'; bar.style.right = '0'; }
    [['Words', function () { write(sel); }], ['Take out', out]].forEach(function (b) {
      var k = document.createElement('button');
      k.type = 'button'; k.textContent = b[0]; k.onclick = b[1];
      bar.append(k);
    });
    box.append(bar);
    document.body.append(box);
  };
  var pick = function (el) { sel = el; mark(); };
  var out = function () {
    if (!sel) return;
    if (sel.dataset && sel.dataset.note) E.notes.splice(+sel.dataset.note, 1);
    else E.gone.push(path(sel));
    sel = null; put(); mark(); save();
  };

  // Words are typed in a field laid over them, which works the same in a drawing and in plain text.
  var write = function (el, x, y) {
    var isNote = el.dataset && el.dataset.note, node = null;
    if (!isNote) {
      var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, near = Infinity;
      while ((n = walk.nextNode())) {
        if (!n.nodeValue.trim() || isCredit(n)) continue;
        var g = document.createRange(); g.selectNodeContents(n);
        var q = g.getBoundingClientRect(), d = x === undefined ? 0 : Math.abs((q.top + q.bottom) / 2 - y) * 3 + Math.max(0, q.left - x, x - q.right);
        if (d < near) { near = d; node = n; }
      }
      if (!node) return;
    }
    var span = document.createRange();
    span.selectNodeContents(node || el);
    var r = span.getBoundingClientRect(), s = getComputedStyle(node ? node.parentElement : el), field = document.createElement('textarea'), was = node ? node.nodeValue.trim() : el.textContent, done = false;
    field.className = 'sc-type'; field.value = was; field.setAttribute('aria-label', 'Words');
    field.style.cssText = 'left:' + (r.left + scrollX - 6) + 'px;top:' + (r.top + scrollY - 5) + 'px;width:' + Math.max(90, r.width + 34) + 'px;height:' + (r.height + 10) + 'px;font:' + s.fontWeight + ' ' + s.fontSize + '/1.35 ' + s.fontFamily;
    var end = function (keep) {
      if (done) return;
      done = true; field.remove();
      var now = field.value.trim().replace(/\s*\n\s*/g, ' ');
      if (!keep || now === was) { if (isNote && !was) { sel = el; out(); } return mark(); }
      if (isNote) { if (now) E.notes[+el.dataset.note].t = now; else E.notes.splice(+el.dataset.note, 1); sel = null; }
      else {
        var p = path(node.parentElement), i = [].indexOf.call(node.parentElement.childNodes, node), old = E.words.find(function (w) { return w.p === p && w.i === i; });
        if (old) old.to = now; else E.words.push({ p: p, i: i, from: was, to: now });
        node.nodeValue = node.nodeValue.replace(was, function () { return now; });
      }
      put(); mark(); save();
    };
    field.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); end(true); } if (e.key === 'Escape') end(false); };
    field.onblur = function () { end(true); };
    document.body.append(field); field.focus(); field.select();
  };

  var ours = function (t) { return t.closest && t.closest('.sc-bar2,.sc-type'); };
  var scaleOf = function (el) { var m = isSvg(el) && el.ownerSVGElement.getScreenCTM(); return m ? m.a : 1; };
  // The connectors that end on a piece follow it, as they do in Scaffolding's Flow.
  var tied = function (el) {
    if (!isSvg(el)) return [];
    var r = el.getBoundingClientRect(), list = [];
    el.ownerSVGElement.querySelectorAll('line').forEach(function (l) {
      if (el.contains(l)) return;
      var m = l.getScreenCTM(), now = ['x1', 'y1', 'x2', 'y2'].map(function (k) { return +l.getAttribute(k); });
      [0, 2].forEach(function (o) {
        var x = now[o] * m.a + m.e, y = now[o + 1] * m.d + m.f;
        if (x > r.left - 16 && x < r.right + 16 && y > r.top - 16 && y < r.bottom + 16) list.push({ l: l, o: o, x: now[o], y: now[o + 1] });
      });
    });
    return list;
  };
  document.addEventListener('pointerdown', function (e) {
    if (!editing || ours(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (document.activeElement && document.activeElement.className === 'sc-type') document.activeElement.blur();
    var t = e.target.closest('.sc-note') || (root.contains(e.target) && e.target !== root ? (e.altKey ? e.target : piece(e.target)) : null);
    if (!t) return pick(null);
    var was = sel === t, p = t.dataset.note ? null : path(t), b = p === null ? null : E.moves[p] || [0, 0];
    pick(t);
    drag = { el: t, p: p, b: b, x: e.clientX, y: e.clientY, s: scaleOf(t), was: was, moved: false, tied: tied(t) };
    window.focus();
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = (e.clientX - drag.x) / drag.s, dy = (e.clientY - drag.y) / drag.s;
    if (!drag.moved && Math.hypot(dx, dy) * drag.s < 4) return;
    drag.moved = true;
    if (drag.p === null) { var n = E.notes[+drag.el.dataset.note]; drag.el.style.left = n.x + dx + 'px'; drag.el.style.top = n.y + dy + 'px'; }
    else drag.el.style.translate = drag.b[0] + dx + 'px ' + (drag.b[1] + dy) + 'px';
    drag.tied.forEach(function (one) { one.l.setAttribute(one.o ? 'x2' : 'x1', one.x + dx); one.l.setAttribute(one.o ? 'y2' : 'y1', one.y + dy); });
    drag.d = [Math.round(dx), Math.round(dy)];
    mark();
  }, true);
  document.addEventListener('pointerup', function (e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) { if (d.was) write(d.el, e.clientX, e.clientY); return; }
    if (d.p === null) { var n = E.notes[+d.el.dataset.note]; n.x = Math.round(n.x + d.d[0]); n.y = Math.round(n.y + d.d[1]); }
    else E.moves[d.p] = [Math.round(d.b[0] + d.d[0]), Math.round(d.b[1] + d.d[1])];
    d.tied.forEach(function (one) { E.ends[path(one.l)] = ['x1', 'y1', 'x2', 'y2'].map(function (k) { return +one.l.getAttribute(k); }); });
    save();
  }, true);
  ['click', 'dblclick', 'mousedown', 'mouseup'].forEach(function (kind) {
    document.addEventListener(kind, function (e) { if (editing && !ours(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
  document.addEventListener('keydown', function (e) {
    if (!editing || ours(e.target)) return;
    var step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); parent.postMessage({ undo: true }, '*'); }
    else if (e.key === 'Escape') pick(null);
    else if (!sel) return;
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); out(); }
    else if (e.key === 'Enter') { e.preventDefault(); write(sel); }
    else if (step) {
      e.preventDefault();
      var k = e.shiftKey ? 10 : 1;
      if (sel.dataset.note) { var n = E.notes[+sel.dataset.note], i = sel.dataset.note; n.x += step[0] * k; n.y += step[1] * k; put(); sel = layer.children[i]; }
      else { var p = path(sel), b = E.moves[p] || [0, 0]; E.moves[p] = [b[0] + step[0] * k, b[1] + step[1] * k]; put(); }
      mark(); save();
    }
    e.stopPropagation();
  }, true);
  addEventListener('message', function (e) {
    if (e.source !== parent || !e.data) return;
    if (e.data.theme && e.data.theme.vars) {
      var dress = document.getElementById('sc-theme') || document.createElement('style'), mode = e.data.theme.mode === 'dark' ? 'dark' : 'light';
      dress.id = 'sc-theme';
      dress.textContent = ':root{color-scheme:' + mode + ';' + Object.keys(e.data.theme.vars).map(function (k) { return '--' + k.replace(/[^a-z0-9-]/g, '') + ':' + String(e.data.theme.vars[k]).replace(/[;{}<]/g, '') + ';'; }).join('') + '}' + SC_RAMPS[mode];
      document.head.append(dress); document.documentElement.dataset.mode = mode; mark();
    }
    if ('edit' in e.data) { editing = !!e.data.edit; document.documentElement.classList.toggle('sc-editing', editing); if (editing) parent.postMessage({ start: JSON.parse(JSON.stringify(E)) }, '*'); else pick(null); }
    if (e.data.note) {
      E.notes.push({ x: 24, y: Math.max(12, Math.round(document.body.getBoundingClientRect().height) - 60), t: 'New text' });
      put(); save(); pick(layer.lastElementChild); window.focus(); write(sel);
    }
  });
  document.addEventListener('click', function (e) {
    var a = !editing && e.target.closest && e.target.closest('a[href^="http"]');
    if (a) { e.preventDefault(); openLink(a.getAttribute('href') || a.href.baseVal); }
  });

  put();
  new ResizeObserver(tell).observe(document.body);
  addEventListener('load', function () { put(); document.getElementById('sc-w').textContent = JSON.stringify(words()).replace(/</g, '\\u003c'); });
})()`
