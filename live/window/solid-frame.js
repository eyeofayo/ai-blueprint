// In a diagram's own page: when the drawing carries its data (<script type="application/json" class="sc-solid">), it is
// drawn again as solid lines that turn, pan and zoom. The flat drawing stays behind it, for the chat and for a fault here.
(function () {
  var flat = document.getElementById('sc-d'), notes = document.getElementById('sc-n'), from = flat.querySelector('script.sc-solid');
  var tell = function (now, why, many) { parent.postMessage({ solid: now, why: why || '', many: many || 0 }, '*'); };
  if (!from) return;
  var data, kit = SolidDiagrams(HL, SolidKit(HL));
  try { data = JSON.parse(from.textContent); } catch (no) { return tell('no', 'its data could not be read'); }
  // Words changed in the flat drawing are changed here too.
  var words = (JSON.parse(document.getElementById('sc-e').textContent || '{}').words) || [];
  var renamed = function (one) {
    if (typeof one === 'string') { var w = words.find(function (each) { return each.from.trim() === one.trim(); }); return w ? w.to.trim() : one; }
    if (Array.isArray(one)) return one.map(renamed);
    if (one && typeof one === 'object') return Object.fromEntries(Object.entries(one).map(function (e) { return [e[0], /^(id|from|to|kind|state)$/.test(e[0]) ? e[1] : renamed(e[1])]; }));
    return one;
  };
  data = renamed(data);
  var faults = kit.check(data);
  if (faults.length) return tell('no', faults[0]);

  var room = document.createElement('div'), host = document.createElement('div'), tools = document.createElement('div'), said = document.createElement('div'), drawn = null;
  room.className = 'sc-room'; host.className = 'sc-host'; tools.className = 'sc-tools'; said.className = 'sc-said';
  room.append(host, tools, said);
  [['home', 'Whole diagram', function () { drawn.home(); }], ['plus', 'Closer', function () { drawn.zoom(1.3); }], ['minus', 'Farther', function () { drawn.zoom(1 / 1.3); }]].forEach(function (one) {
    var b = document.createElement('button'), i = document.createElement('i');
    i.className = 'ti ti-' + one[0]; b.title = one[1]; b.setAttribute('aria-label', one[1]); b.onclick = one[2]; b.append(i); tools.append(b);
  });
  var HOW = 'Drag to move, right drag or Shift to turn, wheel to zoom. Press a part to read it.';
  var show = function (one) {
    said.replaceChildren();
    if (!one) { said.textContent = HOW; return; }
    var name = document.createElement('b'); name.textContent = one.label; said.append(name);
    if (one.state) said.append(' ' + one.state.charAt(0).toUpperCase() + one.state.slice(1) + '.');
    if (one.note) said.append(' ' + one.note);
  };
  var turn = function (on, high) {
    if (high) host.style.height = Math.max(320, Math.min(1400, Number(high) || 0)) + 'px';
    flat.style.display = notes.style.display = on ? 'none' : '';
    if (on && !drawn) { document.body.insertBefore(room, flat); show(null); drawn = kit.mount(host, data, { pick: show, read: function () {} }); }
    if (!on && drawn) { drawn.destroy(); drawn = null; host.replaceChildren(); room.remove(); }
    tell(on ? 'on' : 'off');
  };
  addEventListener('message', function (e) { if (e.source === parent && e.data && 'solid' in e.data) turn(!!e.data.solid, e.data.high); });
  tell('ready', '', data.items ? data.items.length : (from.textContent.match(/"label"/g) || []).length);
})();
