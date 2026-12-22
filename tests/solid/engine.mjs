// The Solidline engine's springs, eases and disposer, with no browser. node engine.mjs
import { readFileSync } from 'node:fs'
const E = new Function(readFileSync(new URL('../../live/window/solid/engine.js', import.meta.url), 'utf8') + '\nreturn SolidEngine;')()
let bad = 0
const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m) }
ok(E.clamp(5, 0, 3) === 3 && E.clamp(-1, 0, 3) === 0, 'clamp')
const sp = E.spring(0); sp.t = 10
let n = 0; while (E.stepS(sp, 1 / 60) && n++ < 2000);
ok(sp.x === 10 && sp.v === 0 && n < 400, `a spring lands exactly on its target (${n} frames)`)
const long = E.spring(0, { k: 120, c: 22 }); long.t = 1
ok(E.stepS(long, 5) === false && long.x === 1, 'a 5 second step is stable and lands')
const stiff = E.spring(0, { k: 4000, c: 90 }); stiff.t = 1
let big = 0; for (let i = 0; i < 40; i++) { E.stepS(stiff, 0.1); big = Math.max(big, Math.abs(stiff.x)) }
ok(big < 1.6 && stiff.x === 1, 'a stiff spring with a long step does not blow up')
const rest = E.spring(3); ok(E.stepS(rest, 0.016) === false && rest.x === 3, 'a spring at rest stays and says so')
const tw = E.tween(0, 700)
ok(E.tdone(tw, 0) && E.tval(tw, 0) === 0, 'a new tween is done')
E.tset(tw, 10, 1000)
ok(!E.tdone(tw, 1100) && E.tval(tw, 1000) === 0 && E.tval(tw, 1700) === 10 && E.tdone(tw, 1700), 'a tween eases from the start to the end in its time')
ok(E.tval(tw, 1175) > 5 && E.tval(tw, 1175) < 9, 'it leaves quickly')
const mid = E.tval(tw, 1300); E.tset(tw, 20, 1300)
ok(Math.abs(E.tval(tw, 1300) - mid) < 1e-9 && E.tval(tw, 2000) === 20, 'a new target starts from where it is')
const t0 = tw.t0; E.tset(tw, 20, 1500); ok(tw.t0 === t0, 'the same target again changes nothing')
const dl = E.tween(0); E.tset(dl, 5, 100, 200); ok(E.tval(dl, 250) === 0 && E.tval(dl, 1000) === 5, 'a delay holds the start')
const log = []; const d = E.disposer(); const target = { addEventListener: (e) => log.push('on ' + e), removeEventListener: (e) => log.push('off ' + e) }
d.add(() => log.push('a')); d.on(target, 'click', () => {}); d.dispose()
ok(log.join() === 'on click,off click,a', 'the disposer undoes in reverse: ' + log.join())
d.dispose(); ok(log.length === 3, 'and only once')
process.exit(bad ? 1 : 0)
