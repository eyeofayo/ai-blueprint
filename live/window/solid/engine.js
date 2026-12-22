/*
 * Solidline engine: the small motion and drawing base under the kit. A plain script with no imports; it defines SolidEngine.
 *
 *   const S = SolidKit(SolidEngine)
 *
 *   mk(tag, attrs, parent)       one SVG element, its attributes set, appended to the parent
 *   clamp(v, a, b)
 *   spring(x, opts)              a damped spring at rest on x: .x value, .v speed, .t target; opts {k 100, c 18, m 1, eps}
 *   stepS(sp, dt)                advances it dt seconds in small steps; true while it still moves; lands exactly on its target
 *   tween(v, dur)                an ease from v that leaves quickly and settles softly: .from .to .t0 .dur .base
 *   tset(tw, to, now, delay)     retarget from where it is now; the same target again changes nothing
 *   tval(tw, now) / tdone(tw, now)
 *   reducedMotion()              true when the reader asked for less motion; springs and tweens then land at once
 *   register(stage, tick)        joins the one shared frame loop; tick(dt seconds, now ms) returns true to be called again;
 *                                gives {wake, unregister}; nothing runs for a stage off screen or in a hidden tab
 *   disposer()                   {add(fn), on(target, event, handler, options), dispose()}
 *   inject(root)                 the base styles for a drawing (tones come from the page's CSS variables)
 */
var SolidEngine = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const mk = (tag, attrs, parent) => {
    const doc = (parent && parent.ownerDocument) || document;
    const el = doc.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };

  let quiet = null;
  const reducedMotion = () => {
    try { return !!(quiet || (quiet = matchMedia('(prefers-reduced-motion: reduce)'))).matches; } catch (no) { return false; }
  };

  const spring = (x, o = {}) => ({ x, v: 0, t: x, k: o.k ?? 100, c: o.c ?? 18, m: o.m ?? 1, eps: o.eps ?? 0.001 });
  const stepS = (sp, dt) => {
    if (reducedMotion()) { sp.x = sp.t; sp.v = 0; return false; }
    if (sp.x === sp.t && sp.v === 0) return false;
    // sub-steps keep a long dt stable
    const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) {
      sp.v += ((sp.t - sp.x) * sp.k - sp.v * sp.c) / sp.m * h;
      sp.x += sp.v * h;
    }
    if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) { sp.x = sp.t; sp.v = 0; return false; }
    return true;
  };

  const ease = (p) => 1 - Math.pow(1 - p, 3);
  const tween = (v, dur = 700) => ({ from: v, to: v, t0: -Infinity, dur, base: dur });
  const tval = (tw, now) => {
    if (now >= tw.t0 + tw.dur) return tw.to;
    if (now <= tw.t0) return tw.from;
    return tw.from + (tw.to - tw.from) * ease((now - tw.t0) / tw.dur);
  };
  const tdone = (tw, now) => now >= tw.t0 + tw.dur;
  const tset = (tw, to, now, delay = 0) => {
    if (to === tw.to) return;
    tw.from = tval(tw, now);
    tw.to = to;
    if (reducedMotion()) { tw.from = to; tw.t0 = -Infinity; return; }
    tw.t0 = now + delay;
  };

  // One frame loop for every stage on the page.
  const stages = new Set();
  let frame = 0, last = 0, watcher = null, running = false;
  const seen = () => {
    if (watcher || typeof IntersectionObserver !== 'function') return;
    watcher = new IntersectionObserver((list) => {
      for (const one of list) for (const s of stages) if (s.stage === one.target) s.on_screen = one.isIntersecting;
      go();
    });
  };
  const run = (now) => {
    frame = 0;
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    if (typeof document !== 'undefined' && document.hidden) return;
    // A stage that wakes itself, or another, while it is drawn is drawn again in the next frame.
    running = true;
    try {
      for (const s of [...stages]) {
        if (!s.on || !s.on_screen) continue;
        s.on = false;
        if (s.tick(dt, now)) s.on = true;
      }
    } finally {
      running = false;
      if ([...stages].some((s) => s.on && s.on_screen)) frame = requestAnimationFrame(run);
    }
  };
  const go = () => {
    if (frame || running) return;
    for (const s of stages) if (s.on && s.on_screen) { last = performance.now() - 16; frame = requestAnimationFrame(run); return; }
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });

  const register = (stage, tick) => {
    seen();
    const s = { stage, tick, on: false, on_screen: true };
    stages.add(s);
    if (watcher && stage && stage.nodeType === 1) watcher.observe(stage);
    return {
      wake: () => { s.on = true; go(); },
      unregister: () => { stages.delete(s); if (watcher && stage && stage.nodeType === 1) watcher.unobserve(stage); }
    };
  };

  const disposer = () => {
    const fns = [];
    return {
      add: (fn) => { fns.push(fn); return fn; },
      on: (target, event, handler, options) => {
        target.addEventListener(event, handler, options);
        fns.push(() => target.removeEventListener(event, handler, options));
        return handler;
      },
      dispose: () => { while (fns.length) { try { fns.pop()(); } catch (no) { /* one failing cleanup must not stop the rest */ } } }
    };
  };

  const BASE = `
[data-solidline] svg{display:block;width:100%;height:100%;user-select:none;-webkit-user-select:none}
[data-solidline] text{font-family:inherit}
@media (prefers-reduced-motion:reduce){[data-solidline] *{transition:none!important;animation:none!important}}
`;
  const injected = new WeakSet();
  const inject = (root) => {
    const doc = root && root.nodeType === 9 ? root : (root && root.ownerDocument) || document;
    const into = root && root.nodeType === 11 ? root : doc.head || doc.documentElement;
    if (injected.has(into)) return;
    injected.add(into);
    const st = doc.createElement('style');
    st.setAttribute('data-solidline-base', '');
    st.textContent = BASE;
    into.appendChild(st);
  };

  return { mk, clamp, spring, stepS, tween, tset, tval, tdone, register, disposer, inject, reducedMotion };
})();
