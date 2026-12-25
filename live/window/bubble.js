// The bubble: every open ticket as a ball on its project's glass globe, in one space that turns, pans and zooms. A ball can be
// moved, and pressed to fly inside it, where the page writes the ticket itself.
//   const b = TicketBubble(host, { colour, tip, open, leave, kept, keep })   colour(name) -> a CSS colour of the page's theme
//   b.update([{ name, tickets: [{ id, title, stage, ink, you, decide }] }])   b.enter(id | null)   b.home()   b.zoom(by)   b.destroy()
const TicketBubble = (host, on) => {
  const canvas = document.createElement('canvas')
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'application')
  host.prepend(canvas)
  const ctx = canvas.getContext('2d')
  const quiet = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const SIZE = { design: 12.5, building: 11.5, testing: 11.5, ready: 11, waiting: 10 }
  const GOLD = Math.PI * (3 - Math.sqrt(5))
  let [w, h, m] = [1, 1, 1]
  let globes = []
  let balls = []
  let seen = []
  let [inside, held, hover, picked] = [null, null, null, null]
  let ran = 0
  let settling = 0
  let raf = 0
  let late = 0
  let dead = false
  const colours = new Map()
  const ink = name => { if (!colours.has(name)) colours.set(name, on.colour(name)); return colours.get(name) }

  // The camera looks at T from a distance D, turned by yaw and pitch. `goal` is where it is going; `cam` follows it.
  const FRONT = { yaw: -0.35, pitch: 0.22 }
  let shape = 0
  const cam = { x: 0, y: 0, z: 0, ...FRONT, D: 900 }
  const goal = { ...cam }
  let pace = 14
  let before = null
  const axes = ({ yaw, pitch }) => {
    const [sa, ca, se, ce] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
    return { r: [ca, sa, 0], u: [-sa * se, ca * se, ce], b: [sa * ce, -ca * ce, se] }
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const lens = () => m * 1.15
  const project = (p, c, ax) => {
    const d = [p[0] - c.x, p[1] - c.y, p[2] - c.z]
    const depth = c.D - dot(d, ax.b)
    const s = lens() / Math.max(0.01, depth)
    return { x: w / 2 + dot(d, ax.r) * s, y: h / 2 - dot(d, ax.u) * s, s, depth }
  }

  // Balls push each other apart and stay inside their globe.
  const spread = (globe, turns, fixed) => {
    const list = globe.balls
    let moved = false
    for (let turn = 0; turn < turns; turn += 1) {
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const [a, b] = [list[i], list[j]]
          const d = [b.at[0] - a.at[0] || 0.01, b.at[1] - a.at[1] || 0.01, b.at[2] - a.at[2] || 0.01]
          const far = Math.hypot(...d)
          const push = (a.r + b.r + 1.5 - far) / far
          if (push <= 0.0005) continue
          moved = true
          const share = a === fixed ? [0, 1] : b === fixed ? [1, 0] : [0.5, 0.5]
          for (let k = 0; k < 3; k += 1) { a.at[k] -= d[k] * push * share[0]; b.at[k] += d[k] * push * share[1] }
        }
      }
      for (const one of list) {
        const far = Math.hypot(...one.at)
        const most = Math.max(0, globe.R - one.r - 1)
        if (far > most) one.at = one.at.map(v => v * most / far)
      }
    }
    return moved
  }
  const pack = () => {
    const ordered = [...globes].sort((a, b) => b.R - a.R)
    const wide = clamp(w / h, 0.45, 2.2)
    shape = wide
    const ax = axes(FRONT)
    ordered.forEach((one, i) => { one.c = [Math.cos(i * GOLD) * i * 26, 0, Math.sin(i * GOLD) * i * 26] })
    for (let turn = 0; turn < 900; turn += 1) {
      for (const one of ordered) { one.c[0] *= 1 - 0.008 / wide; one.c[1] = 0; one.c[2] *= 1 - 0.008 * wide }
      for (let i = 0; i < ordered.length; i += 1) {
        for (let j = i + 1; j < ordered.length; j += 1) {
          const [a, b] = [ordered[i], ordered[j]]
          const d = [b.c[0] - a.c[0] || 0.1, b.c[1] - a.c[1], b.c[2] - a.c[2] || 0.1]
          const far = Math.hypot(...d)
          const push = (a.R + b.R + 12 - far) / far
          if (push <= 0) continue
          const share = a.R / (a.R + b.R)
          for (let k = 0; k < 3; k += 1) { a.c[k] -= d[k] * push * (1 - share); b.c[k] += d[k] * push * share }
        }
      }
    }
    // Set out on the sheet facing the first view, a little nearer or farther by turns.
    ordered.forEach((one, i) => { const [x, , z] = one.c; one.c = ax.r.map((v, k) => v * x + ax.u[k] * z + ax.b[k] * (i % 3 - 1) * 7) })
  }
  const world = ball => ball.globe.c.map((v, k) => v + ball.at[k])

  // The distance that shows a set of spheres whole.
  const framed = (spheres, turn = goal) => {
    if (!spheres.length) return { ...goal }
    const mid = k => (Math.max(...spheres.map(s => s.c[k] + s.R)) + Math.min(...spheres.map(s => s.c[k] - s.R))) / 2
    const c = { x: mid(0), y: mid(1), z: mid(2), yaw: turn.yaw, pitch: turn.pitch, D: 400 }
    const ax = axes(c)
    for (let i = 0; i < 24; i += 1) {
      const over = Math.max(...spheres.map(s => { const p = project(s.c, c, ax); const r = s.R * p.s; return Math.max((Math.abs(p.x - w / 2) + r) / (w / 2 - 14), (Math.abs(p.y - h / 2) + r) / (h / 2 - 30)) }))
      c.D = clamp(c.D * (1 + (over - 1) * 0.8), 20, 20000)
    }
    return c
  }
  // Where the browser holds a page's animation back, the view goes straight to where it was going.
  const land = () => { cancelAnimationFrame(raf); Object.assign(cam, goal); host.classList.add('flat'); frame(performance.now()) }
  const next = () => { raf = requestAnimationFrame(now => { host.classList.remove('flat'); frame(now) }); late = setTimeout(land, 300) }
  const wake = () => { if (!raf && !dead) { ran = 0; next() } }
  const glide = (to, how = 5) => { Object.assign(goal, to); pace = quiet.matches ? 1000 : how; wake() }
  const home = (now = false) => {
    const to = framed(globes, FRONT)
    if (now) Object.assign(cam, to, quiet.matches ? {} : { D: to.D * 1.7 })
    glide(to)
  }

  // One great circle of a sphere, seen edge on or wide open by how its axis `n` stands to the eye: the near half and the far half.
  const ring = (x, y, r, n, ax, near, far) => {
    const [nx, ny, nz] = [dot(n, ax.r), -dot(n, ax.u), dot(n, ax.b)]
    const turn = Math.atan2(ny, nx) + Math.PI / 2
    const half = (from, alpha) => {
      if (!alpha) return
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * Math.abs(nz), turn, from, from + Math.PI)
      ctx.stroke()
    }
    const front = nz > 0 ? 0 : Math.PI
    half(front, near)
    half(front + Math.PI, far)
  }
  const wrap = (text, wide, most) => {
    const lines = ['']
    for (const word of text.split(/\s+/)) {
      const now = lines.at(-1)
      const next = now ? `${now} ${word}` : word
      if (!now || ctx.measureText(next).width <= wide) lines[lines.length - 1] = next
      else lines.push(word)
    }
    const cut = line => { let out = line; while (out.length > 1 && ctx.measureText(`${out}…`).width > wide) out = out.slice(0, -1); return `${out.trimEnd()}…` }
    const shown = lines.slice(0, most).map(line => (ctx.measureText(line).width > wide ? cut(line) : line))
    if (lines.length > most) shown[most - 1] = cut(`${shown[most - 1].replace(/…$/, '')} `)
    return shown
  }
  let family = ''
  const drawBall = (one, ax) => {
    const { ball, x, y, r, back, alpha } = one
    const colour = ink(ball.t.ink)
    const lit = ball === hover || ball === held || ball === picked || ball.t.id === inside
    const small = Array.from({ length: Math.min(6, ball.t.decide) }, (_, i) => {
      const a = i / Math.min(6, ball.t.decide) * Math.PI * 2 + ball.t.id
      return project(world(ball).map((v, k) => v + [Math.cos(a), Math.sin(a) * 0.9, Math.sin(a) * 0.44][k] * ball.r * 1.32), cam, ax)
    })
    const dotOf = p => {
      ctx.globalAlpha = alpha * (back ? 0.5 : 1)
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(1.6, ball.r * 0.19 * p.s), 0, 7)
      ctx.fillStyle = ink('--text-danger')
      ctx.fill()
    }
    small.filter(p => p.depth > one.depth).forEach(dotOf)
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 7)
    ctx.fillStyle = ink('--surface-2')
    ctx.fill()
    ctx.fillStyle = colour
    ctx.globalAlpha = alpha * (lit ? 0.24 : back ? 0.07 : 0.14)
    ctx.fill()
    // The side away from the light, as one flat shade.
    ctx.globalAlpha = alpha * (back ? 0.05 : 0.12)
    ctx.beginPath()
    ctx.arc(x, y, r, -0.35, Math.PI * 0.85)
    ctx.arc(x - r * 0.28, y - r * 0.3, r * 1.02, Math.PI * 0.72, -0.2, true)
    ctx.fill()
    ctx.strokeStyle = colour
    ctx.lineWidth = 1
    if (r > 9) ring(x, y, r, [0, 0, 1], ax, alpha * (back ? 0.12 : 0.28), 0)
    ctx.globalAlpha = alpha * (back ? 0.4 : 1)
    ctx.lineWidth = (ball.t.you ? 2 : 1.2) + (lit ? 1 : 0)
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 7)
    ctx.stroke()
    small.filter(p => p.depth <= one.depth).forEach(dotOf)
    if (ball.t.id === inside && cam.D < goal.D * 1.4) return
    if (r < 13 || back) return
    ctx.globalAlpha = alpha
    ctx.fillStyle = ink('--text-primary')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (r < 32) {
      ctx.font = `600 ${clamp(r * 0.55, 10, 13)}px ${family}`
      return ctx.fillText(`#${ball.t.id}`, x, y)
    }
    const size = clamp(r * 0.24, 11, 20)
    ctx.font = `500 ${size}px ${family}`
    const lines = wrap(ball.t.title, r * 1.55, r < 44 ? 3 : 4)
    lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * 1.22))
  }
  const paint = () => {
    const ax = axes(cam)
    const ratio = devicePixelRatio || 1
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    seen = []
    const shells = globes.map(globe => ({ globe, ...project(globe.c, cam, ax) })).filter(one => one.depth > -one.globe.R).sort((a, b) => b.depth - a.depth)
    const names = []
    for (const { globe, x, y, s, depth } of shells) {
      const outside = depth > globe.R * 1.04
      const r = outside ? lens() * globe.R / Math.sqrt(depth * depth - globe.R * globe.R) : 0
      if (r) {
        ctx.strokeStyle = ink('--text-accent')
        ctx.fillStyle = ink('--text-accent')
        ctx.globalAlpha = 0.045
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 7)
        ctx.fill()
        ctx.lineWidth = 1
        ring(x, y, r, [0, 0, 1], ax, 0.3, 0.12)
        ring(x, y, r, [1, 0, 0], ax, 0.18, 0.08)
        ring(x, y, r, [0, 1, 0], ax, 0.18, 0.08)
        ctx.globalAlpha = 0.6
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 7)
        ctx.stroke()
        if (r < m * 0.85) names.push({ globe, x, y: y - r - 9 })
        seen.push({ globe, x, y, r })
      }
      const list = globe.balls.map(ball => {
        const p = project(world(ball), cam, ax)
        const near = ball.r * 1.05
        const open = ball.t.id === inside
        return { ball, x: p.x, y: p.y, depth: p.depth, r: lens() * ball.r / Math.sqrt(Math.max(1, p.depth * p.depth - ball.r * ball.r)), back: !open && globe.balls.length > 3 && p.depth > depth + globe.R * 0.12, alpha: open ? 1 : clamp((p.depth - near) / (ball.r * 1.2), 0, 1) * (inside && p.depth < cam.D * 0.98 ? 0 : 1) }
      }).filter(one => one.depth > one.ball.r && one.alpha > 0.01 && one.x > -one.r && one.x < w + one.r && one.y > -one.r && one.y < h + one.r).sort((a, b) => b.depth - a.depth)
      for (const one of list) { drawBall(one, ax); seen.push(one) }
    }
    if (inside) return
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    const taken = []
    for (const { globe, x, y } of names.sort((a, b) => b.globe.R - a.globe.R)) {
      const yours = globe.balls.filter(one => one.t.you).length
      const all = [[`${globe.name} `, '--text-primary', 600], [`${globe.balls.length} open`, '--text-secondary', 500], [yours ? `, ${yours} on you` : '', '--text-danger', 500]]
      const words = w < 560 ? [[globe.name, '--text-primary', 600], [` ${globe.balls.length}`, yours ? '--text-danger' : '--text-secondary', 600]] : all
      const wide = words.map(([text, , weight]) => { ctx.font = `${weight} 13px ${family}`; return ctx.measureText(text).width })
      let left = x - wide.reduce((a, b) => a + b, 0) / 2
      const top = Math.max(16, y)
      const span = x * 2 - left * 2
      left = clamp(left, 8, Math.max(8, w - span - 8))
      if (taken.some(one => Math.abs(one.top - top) < 18 && one.left < left + span + 8 && left < one.left + one.span + 8)) continue
      taken.push({ left, top, span })
      ctx.globalAlpha = 0.86
      ctx.fillStyle = ink('--surface-0')
      ctx.fillRect(left - 5, top - 13, span + 10, 18)
      ctx.globalAlpha = 1
      ctx.textAlign = 'left'
      words.forEach(([text, colour, weight], i) => { ctx.font = `${weight} 13px ${family}`; ctx.fillStyle = ink(colour); ctx.fillText(text, left, top); left += wide[i] })
    }
    ctx.globalAlpha = 1
  }
  const frame = now => {
    raf = 0
    clearTimeout(late)
    if (dead) return
    const dt = ran ? Math.min(0.05, (now - ran) / 1000) : 0.016
    ran = now
    const k = 1 - Math.exp(-dt * pace)
    let still = true
    for (const part of ['x', 'y', 'z', 'yaw', 'pitch']) {
      const off = goal[part] - cam[part]
      cam[part] += off * k
      if (Math.abs(off) > (part === 'yaw' || part === 'pitch' ? 0.0006 : cam.D * 0.0004)) still = false
      else cam[part] = goal[part]
    }
    const off = Math.log(goal.D / cam.D)
    cam.D *= Math.exp(off * k)
    if (Math.abs(off) > 0.001) still = false
    else cam.D = goal.D
    if (held || settling > 0) {
      const globe = held?.globe ?? settled
      const moving = globe && spread(globe, 6, held)
      settling = held ? 40 : moving ? settling - 1 : 0
      if (!held && settling <= 0) remember(globe)
      still = false
    }
    paint()
    if (inside && !ready && Math.abs(off) < 0.06) { ready = true; on.open(inside) }
    if (!still) next()
  }
  let settled = null
  let ready = false
  const remember = globe => { if (globe) on.keep({ ...on.kept(), ...Object.fromEntries(globe.balls.map(one => [one.t.id, one.at.map(v => Math.round(v * 10) / 10)])) }) }

  const update = groups => {
    const old = new Map(balls.map(one => [one.t.id, one]))
    const was = globes.map(one => `${one.name}:${one.balls.length}`).join()
    const kept = on.kept()
    globes = groups.filter(one => one.tickets.length).map(({ name, tickets }) => {
      const n = tickets.length
      const wide = 11.5
      const globe = { name, c: globes.find(one => one.name === name)?.c ?? [0, 0, 0], R: n === 1 ? wide * 1.7 : Math.max(wide * 2.5, wide * (1.25 + Math.sqrt(n / 1.9))) }
      // The ones waiting on the reader stand at the front.
      const spots = Array.from({ length: n }, (_, i) => {
        const up = n === 1 ? 0 : 1 - (i + 0.5) * 2 / n
        const flat = Math.sqrt(1 - up * up)
        return [Math.cos(i * GOLD) * flat, Math.sin(i * GOLD) * flat, up]
      }).sort((a, b) => (a[1] - a[0] * 0.35 - a[2] * 0.2) - (b[1] - b[0] * 0.35 - b[2] * 0.2))
      const order = [...tickets].sort((a, b) => Number(b.you) - Number(a.you) || b.decide - a.decide || a.id - b.id)
      globe.balls = order.map((t, i) => {
        const r = SIZE[t.stage] ?? 11
        const at = old.get(t.id)?.at ?? kept[t.id] ?? spots[i].map(v => v * (n === 1 ? 0 : globe.R - r - 1.5))
        return { t, r, globe, at: [...at] }
      })
      spread(globe, 60)
      return globe
    })
    balls = globes.flatMap(one => one.balls)
    if (picked) picked = balls.find(one => one.t.id === picked.t.id) ?? null
    hover = null
    if (was !== globes.map(one => `${one.name}:${one.balls.length}`).join()) {
      pack()
      if (!inside) home(!was)
    }
    if (inside && !balls.some(one => one.t.id === inside)) return enter(null)
    if (inside) fly(balls.find(one => one.t.id === inside))
    canvas.setAttribute('aria-label', `${balls.length} open tickets in ${globes.length} projects. Arrow keys go from one to the next, Enter opens it.`)
    wake()
  }
  const fly = ball => { const [x, y, z] = world(ball); glide({ x, y, z, D: Math.max(ball.r * 1.35, lens() * ball.r / (Math.hypot(w, h) * 0.52)) }, 4.5) }
  const enter = id => {
    if (id === inside) return
    if (id === null) {
      inside = null
      ready = false
      on.leave()
      glide(before ?? framed(globes))
      before = null
      return
    }
    const ball = balls.find(one => one.t.id === id)
    if (!ball) return
    if (!inside) before = { ...goal }
    inside = id
    ready = false
    on.leave()
    on.tip(null)
    fly(ball)
  }
  const zoom = (by, px = w / 2, py = h / 2) => {
    const D = clamp(goal.D / by, 16, framed(globes).D * 4)
    const k = 1 - D / goal.D
    const ax = axes(goal)
    const [ox, oy] = [(px - w / 2) / lens() * goal.D * k, (h / 2 - py) / lens() * goal.D * k]
    glide({ x: goal.x + ax.r[0] * ox + ax.u[0] * oy, y: goal.y + ax.r[1] * ox + ax.u[1] * oy, z: goal.z + ax.r[2] * ox + ax.u[2] * oy, D }, 14)
  }
  const pan = (dx, dy) => {
    const ax = axes(goal)
    const [ox, oy] = [-dx / lens() * goal.D, dy / lens() * goal.D]
    glide({ x: goal.x + ax.r[0] * ox + ax.u[0] * oy, y: goal.y + ax.r[1] * ox + ax.u[1] * oy, z: goal.z + ax.u[2] * oy }, 30)
  }
  const turn = (dx, dy) => glide({ yaw: goal.yaw - dx * 0.007, pitch: clamp(goal.pitch + dy * 0.007, -1.45, 1.45) }, 18)

  const ballAt = (x, y, slack = 2) => { for (let i = seen.length - 1; i >= 0; i -= 1) if (seen[i].ball && Math.hypot(seen[i].x - x, seen[i].y - y) <= seen[i].r + slack) return seen[i]; return null }
  const globeAt = (x, y) => [...seen].reverse().find(one => one.globe && !one.ball && Math.hypot(one.x - x, one.y - y) <= one.r)?.globe
  const spot = e => { const box = canvas.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top] }
  const hands = new Map()
  let grab = null
  const over = new AbortController()
  const listen = (target, name, run, how = {}) => target.addEventListener(name, run, { signal: over.signal, ...how })
  listen(canvas, 'contextmenu', e => e.preventDefault())
  listen(canvas, 'pointerdown', e => {
    if (inside) return
    canvas.setPointerCapture(e.pointerId)
    const [x, y] = spot(e)
    hands.set(e.pointerId, [x, y])
    on.tip(null)
    if (hands.size === 2) { grab = { kind: 'pinch' }; held = null; return }
    const hit = e.button === 0 && !e.shiftKey ? ballAt(x, y, e.pointerType === 'touch' ? 8 : 2) : null
    grab = { kind: hit ? 'ball' : e.pointerType === 'touch' || e.button !== 0 || e.shiftKey ? 'turn' : 'pan', hit, from: [x, y], went: false }
  })
  listen(canvas, 'pointermove', e => {
    const [x, y] = spot(e)
    const last = hands.get(e.pointerId)
    if (!last) {
      if (inside) return
      const hit = ballAt(x, y)
      if ((hit?.ball ?? null) !== hover) { hover = hit?.ball ?? null; canvas.style.cursor = hover ? 'pointer' : 'grab'; wake() }
      return on.tip(hit && hit.r < 44 ? hit.ball.t : null, x, y)
    }
    const [dx, dy] = [x - last[0], y - last[1]]
    if (grab?.kind === 'pinch' && hands.size === 2) {
      const [a, b] = [...hands.values()].map(one => [...one])
      hands.set(e.pointerId, [x, y])
      const [c, d] = [...hands.values()]
      pan((c[0] + d[0] - a[0] - b[0]) / 2, (c[1] + d[1] - a[1] - b[1]) / 2)
      const grow = Math.hypot(c[0] - d[0], c[1] - d[1]) / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))
      return zoom(grow, (c[0] + d[0]) / 2, (c[1] + d[1]) / 2)
    }
    if (!grab || (!grab.went && Math.hypot(x - grab.from[0], y - grab.from[1]) < 5)) return
    if (!grab.went) { grab.went = true; canvas.style.cursor = 'grabbing' }
    hands.set(e.pointerId, [x, y])
    if (grab.kind === 'pan') return pan(dx, dy)
    if (grab.kind === 'turn') return turn(dx, dy)
    if (grab.kind !== 'ball') return
    held = grab.hit.ball
    const ax = axes(cam)
    const s = project(world(held), cam, ax).s
    held.at = held.at.map((v, k) => v + ax.r[k] * dx / s - ax.u[k] * dy / s)
    wake()
  })
  const up = e => {
    if (!hands.delete(e.pointerId)) return
    const [x, y] = spot(e)
    const was = grab
    if (!hands.size || was?.kind === 'pinch') grab = null
    canvas.style.cursor = 'grab'
    if (held) { settled = held.globe; settling = 40; held = null; return wake() }
    if (!was || was.went || was.kind === 'pinch' || e.type === 'pointercancel') return
    if (was.hit) return on.pick(was.hit.ball.t.id)
    if (e.button !== 0) return
    const globe = globeAt(x, y)
    if (globe) glide(framed([globe]))
    else home()
  }
  listen(canvas, 'pointerup', up)
  listen(canvas, 'pointercancel', up)
  listen(canvas, 'pointerleave', () => { if (!hands.size) { hover = null; on.tip(null); wake() } })
  listen(canvas, 'wheel', e => {
    if (inside) return
    e.preventDefault()
    on.tip(null)
    zoom(Math.exp(-e.deltaY * (e.deltaMode ? 30 : 1) * 0.0016), ...spot(e))
  }, { passive: false })
  listen(canvas, 'keydown', e => {
    if (inside || e.ctrlKey || e.metaKey || e.altKey) return
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (e.shiftKey && step) turn(e.key === 'ArrowRight' ? 40 : e.key === 'ArrowLeft' ? -40 : 0, e.key === 'ArrowDown' ? 40 : e.key === 'ArrowUp' ? -40 : 0)
    else if (step && balls.length) {
      const at = balls.indexOf(picked)
      picked = balls[(at + step + balls.length) % balls.length] ?? balls[0]
      const [x, y, z] = world(picked)
      glide({ x, y, z, D: Math.min(goal.D, picked.globe.R * 2.6) })
      on.tip(picked.t, w / 2, h / 2)
    } else if (e.key === 'Enter' && picked) on.pick(picked.t.id)
    else if (e.key === '+' || e.key === '=') zoom(1.3)
    else if (e.key === '-') zoom(1 / 1.3)
    else if (e.key === 'Home') home()
    else return
    e.preventDefault()
  })
  const fit = () => {
    const box = host.getBoundingClientRect()
    if (!box.width || !box.height) return
    const first = w === 1
    ;[w, h] = [box.width, box.height]
    m = Math.min(w, h)
    const ratio = devicePixelRatio || 1
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    family = getComputedStyle(host).fontFamily
    if (globes.length && Math.abs(Math.log(clamp(w / h, 0.45, 2.2) / shape)) > 0.35) pack()
    if (inside) fly(balls.find(one => one.t.id === inside))
    else home(first)
    paint()
  }
  const sizes = new ResizeObserver(fit)
  sizes.observe(host)
  const recolour = () => { colours.clear(); wake() }
  const theme = new MutationObserver(recolour)
  theme.observe(document.documentElement, { attributes: true })
  listen(matchMedia('(prefers-color-scheme: dark)'), 'change', recolour)
  document.fonts?.ready.then(wake)

  return {
    update, enter, home: () => home(), zoom, turn,
    /** Whether the view has arrived inside a ball. */
    inside: () => ready,
    /** Where a ticket's ball is now, for a check. */
    where: id => { const one = seen.find(each => each.ball?.t.id === id); return one && { x: one.x, y: one.y, r: one.r, back: one.back } },
    destroy: () => { dead = true; cancelAnimationFrame(raf); clearTimeout(late); over.abort(); sizes.disconnect(); theme.disconnect(); canvas.remove() },
  }
}
