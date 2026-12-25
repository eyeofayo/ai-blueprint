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
  // One project's ball fills the view when it was asked for by name, until All of it is pressed.
  let aim = ''
  const home = (now = false) => {
    const one = globes.filter(each => aim && each.name.toLowerCase() === aim)
    const to = framed(one.length ? one : globes, FRONT)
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
    update, enter, home: () => { aim = ''; home() }, zoom, turn,
    /** Flies to one project's ball. */
    visit: name => { aim = name.toLowerCase(); home() },
    /** Whether the view has arrived inside a ball. */
    inside: () => ready,
    /** Where a ticket's ball is now, for a check. */
    where: id => { const one = seen.find(each => each.ball?.t.id === id); return one && { x: one.x, y: one.y, r: one.r, back: one.back } },
    destroy: () => { dead = true; cancelAnimationFrame(raf); clearTimeout(late); over.abort(); sizes.disconnect(); theme.disconnect(); canvas.remove() },
  }
}

// The planner as a Claude artifact, read from the artifact's own storage. Projects down the left, the page in the
// middle, what is on it down the right, and every page in the round button's menu. The mod writes the diagrams and
// tickets there as they are made; what is changed here is written there too, and the mod brings it back.
{
  const ALL = 'Everything'
  const STAGES = [['design', 'Design'], ['ready', 'Ready'], ['building', 'Building'], ['testing', 'Testing'], ['waiting', 'Waiting'], ['done', 'Done']]
  const LOOK = { design: ['design', 'ti-palette', '--text-design'], ready: ['', 'ti-circle', '--text-secondary'], building: ['accent', 'ti-progress', '--text-accent'], testing: ['testing', 'ti-flask', '--text-testing'], waiting: ['warning', 'ti-clock', '--text-warning'], done: ['success', 'ti-circle-check', '--text-success'] }
  const OLD = { decide: 'design', yours: 'ready' }
  const el = (tag, set = {}, ...kids) => {
    const n = document.createElement(tag)
    for (const [k, v] of Object.entries(set)) {
      if (k.startsWith('on')) n[k] = v
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v)
    }
    n.append(...kids.flat(9).filter(x => x || x === 0))

    return n
  }
  const put = (node, ...kids) => node.replaceChildren(...kids.flat(9).filter(x => x || x === 0))
  const icon = name => el('i', { class: `ti ti-${name}`, 'aria-hidden': 'true' })
  const stageBadge = (s, n) => el('span', { class: `sc-badge ${LOOK[s][0]}` }, icon(LOOK[s][1].slice(3)), n)
  const youBadge = onclick => el('span', { class: 'sc-badge danger', ...(onclick && { role: 'button', tabindex: 0, onclick }) }, icon('user-exclamation'), 'Waiting on you')
  const [left, main, right, fab] = ['left', 'page', 'right', 'fab'].map(id => document.getElementById(id))
  const tickets = new Map()
  const drawings = new Map()
  let plan = { projects: [], lists: [] }
  let points = {}
  // The agents and programs the chats run, newest first.
  let runs = []
  let db
  const state = { stage: '', peek: null, menu: false, filter: '', doneAll: false, adding: false, shown: '', naming: '', sure: '', flat: false, span: 'day', rowsAll: false, made: new Map(), typed: new Map() }
  let frame
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()
  const slug = text => String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page'

  // Tickets kept before the five stages are read as the new ones.
  const ticketOf = one => (OLD[one.state] ? { ...one, state: OLD[one.state], you: true } : one)
  const allTickets = () => [...tickets.values()].map(ticketOf).filter(one => LOOK[one.state]).sort((a, b) => a.id - b.id)
  const projects = () => {
    const list = allTickets()
    const much = name => list.filter(one => same(one.group, name)).length
    const names = [...(plan.projects ?? []), ...list.map(one => one.group), ...[...drawings.values()].map(one => one.project)].filter(one => one && !same(one, ALL))

    return [ALL, ...names.filter((one, at) => names.findIndex(each => same(each, one)) === at).sort((a, b) => much(b) - much(a))]
  }
  const inProject = p => allTickets().filter(one => p === ALL || same(one.group, p))
  const youCount = p => inProject(p).filter(one => one.you && one.state !== 'done').length
  // A project's diagrams, one page per name, newest first; each page holds its versions.
  const diagramsOf = p => {
    const pages = []
    for (const one of [...drawings.values()].sort((a, b) => b.made - a.made)) {
      if (!same(one.project, p)) continue
      const there = pages.find(each => same(each.page, one.page))
      if (there) there.versions.push(one)
      else pages.push({ page: one.page, versions: [one] })
    }

    return pages
  }
  // A diagram is drawn in solid lines, or is a flow of boxes joined by arrows. Everything else Claude draws, cards, tables and
  // lists, is a page to read and is kept apart from them.
  const SOLID = /class=["']?sc-solid/
  const isDiagram = d => SOLID.test(d.versions[0].code) || /<marker[\s>]|marker-end/.test(d.versions[0].code)
  const listsOf = p => (plan.lists ?? []).filter(one => same(one.project, p)).map(one => one.name)

  // What belongs together: a ticket with the diagrams and tickets it is tied to, names, or is named by. A small number in a
  // diagram is more often a step than a ticket, so those count only when the ticket itself is tied to it.
  const named = text => [...String(text).matchAll(/#(\d{1,6})\b/g)].map(one => Number(one[1]))
  const inDrawing = new Map()
  const namedIn = one => {
    const mark = `${one.id}@${one.stamp}`
    if (!inDrawing.has(mark)) inDrawing.set(mark, new Set([...named(one.code.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).filter(n => n > 9), ...[...one.code.matchAll(/ticket\.(\d+)\./g)].map(each => Number(each[1]))]))

    return inDrawing.get(mark)
  }
  const wordsIn = t => [t.title, t.asked, t.advice, t.note, ...(t.points ?? []).map(p => p.text), ...(t.decisions ?? []).flatMap(one => [one.ask, one.why])].filter(Boolean).join('\n')
  const holds = (d, t) => d.versions.some(one => (t.drawings ?? []).includes(one.id))
  const goesWith = (d, t, text = wordsIn(t).toLowerCase()) => holds(d, t) || namedIn(d.versions[0]).has(t.id) || (d.page.length > 11 && text.includes(d.page.toLowerCase()))
  const diagramsFor = t => {
    const text = wordsIn(t).toLowerCase()

    return projects().flatMap(p => diagramsOf(p).map(d => ({ ...d, project: p }))).filter(d => goesWith(d, t, text)).sort((a, b) => holds(b, t) - holds(a, t))
  }
  const ticketsFor = d => allTickets().filter(t => goesWith(d, t))
  const ticketsNear = t => {
    const mine = new Set(named(wordsIn(t)))

    return allTickets().filter(one => one.id !== t.id && (mine.has(one.id) || named(wordsIn(one)).includes(t.id) || (one.drawings ?? []).some(id => t.drawings?.includes(id))))
  }

  // Where the reader is: a plain #project or #project--page.
  const here = () => {
    const [first, second = ''] = location.hash.slice(1).split('--')
    const project = projects().find(one => slug(one) === first) ?? ALL
    const pages = ['Board', 'Timeline', 'Builds', 'Decisions', ...(project === ALL ? ['Bubble', 'Live values'] : []), ...listsOf(project), ...diagramsOf(project).map(one => one.page)]

    return { project, page: pages.find(one => slug(one) === second) ?? 'Board' }
  }
  const go = (project, page = 'Board') => {
    state.menu = false
    state.filter = ''
    location.hash = page === 'Board' ? slug(project) : `${slug(project)}--${slug(page)}`
  }
  // From anywhere to one ticket on another page: it is brought into view there and lights up once; in the bubble it opens.
  const show = (t, page) => {
    const was = location.hash
    state.peek = null
    state.look = { id: t.id, page }
    drawPeek()
    go(page === 'Bubble' ? ALL : t.group || ALL, page === 'Board' && listsOf(t.group).some(name => same(name, t.page)) ? t.page : page)
    if (location.hash === was) arrive()
  }
  const arrive = () => {
    const look = state.look
    state.look = null
    const t = look && allTickets().find(one => one.id === look.id)
    if (!t) return
    if (look.page === 'Bubble') return openPeek(t)
    state.stage = t.state
    if (look.page === 'Board' && t.state === 'done') state.doneAll = true
    if (look.page === 'Timeline') Object.assign(state, { span: 'all', rowsAll: true })
    if (look.page === 'Decisions' && !toDecide(t).length) state.answered = true
    draw()
    const spot = main.querySelector(`[data-ticket="${t.id}"]`)
    spot?.scrollIntoView({ block: 'center' })
    spot?.classList.add('here')
  }
  // A ticket's number in a text opens that ticket.
  const linked = (text, self) => String(text).split(/(#\d{1,6}\b)/).map(part => {
    const t = /^#\d+$/.test(part) && Number(part.slice(1)) !== self && allTickets().find(one => one.id === Number(part.slice(1)))

    return t ? el('button', { class: 'tref', title: t.title, onclick: () => openPeek(t) }, part) : part
  })

  // A page that changed since it was last opened carries a dot; what was seen is this browser's own business.
  const marks = (() => { try { return JSON.parse(localStorage.getItem('seen')) ?? {} } catch { return {} } })()
  const remember = () => { try { localStorage.setItem('seen', JSON.stringify(marks)) } catch { /* only the dots are lost */ } }
  const isNew = (project, d) => (marks[`${slug(project)}--${slug(d.page)}`] ?? marks.since ?? 0) < d.versions[0].made

  const toast = text => { const t = el('div', { class: 'toast', role: 'status' }, text); document.body.append(t); setTimeout(() => t.remove(), 3200) }
  // What was changed here stays in this browser until the storage has answered that it holds it, and is sent again until it does.
  const unsaved = new Map((() => { try { return JSON.parse(localStorage.getItem('unsaved')) ?? [] } catch { return [] } })())
  const sending = new Set()
  let refused = ''
  const hold = () => { try { localStorage.setItem('unsaved', JSON.stringify([...unsaved])) } catch { /* they are held while the page is open */ } }
  const joined = (was, fields) => ({ ...was, ...fields, ...(fields.decisions && was?.decisions && { decisions: was.decisions.map(one => ({ ...one, ...fields.decisions.find(each => each.ask === one.ask) })) }) })
  const putBack = () => { for (const [path, { fields }] of unsaved) if (path.startsWith('tickets/')) tickets.set(path.slice(8), joined(tickets.get(path.slice(8)), fields)) }
  const sendIt = async path => {
    if (sending.has(path)) return false
    sending.add(path)
    try {
      for (let turn = 0; unsaved.has(path); turn += 1) {
        const one = unsaved.get(path)
        try {
          if (!db) throw new Error('still connecting')
          await Promise.race([db.doc(path)[one.how](one.fields), new Promise((_, no) => setTimeout(() => no(new Error('no answer from the storage')), 12000))])
          if (unsaved.get(path) === one) unsaved.delete(path)
          hold()
          refused = ''
          turn = -1
        } catch (error) {
          refused = String(error?.code ? `${error.code}: ${error.message ?? ''}` : error?.message ?? error).slice(0, 160)
          if (turn > 1) return false
          await new Promise(done => setTimeout(done, [1000, 4000][turn]))
        }
      }

      return true
    } finally {
      sending.delete(path)
      drawUnsaved()
    }
  }
  const write = (path, fields, how = 'update') => {
    const was = unsaved.get(path)
    unsaved.set(path, { how: was?.how === 'set' ? 'set' : how, fields: { ...was?.fields, ...fields } })
    hold()

    return sendIt(path)
  }
  // Said plainly, with the reason, for as long as something is not saved; the words can be taken to the chat instead.
  const drawUnsaved = () => {
    document.querySelector('.unsaved')?.remove()
    if (!unsaved.size || !refused) return
    const lines = [...unsaved].filter(([path]) => path.startsWith('tickets/')).flatMap(([path, { fields }]) => {
      const t = tickets.get(path.slice(8))

      return [...(fields.decisions ?? []).filter(one => one.answer).map(one => `${one.ask} ${wordsOf(one)}`), fields.reply && `My answer: ${fields.reply}`, fields.state && `Move it to ${nameOf(fields.state)}`].filter(Boolean).map(text => `#${path.slice(8)} ${t?.title ?? ''}: ${text}`)
    })
    document.body.append(el('div', { class: 'unsaved', role: 'alert' }, el('b', {}, `${unsaved.size} not saved yet`), el('span', {}, `Kept in this browser. Reason: ${refused}`),
      el('span', { class: 'pair' }, el('button', { class: 'sc-btn xs', onclick: () => [...unsaved.keys()].forEach(path => void sendIt(path)) }, icon('refresh'), 'Try again'),
        lines.length > 0 && el('button', { class: 'sc-btn solid xs', onclick: () => talk(`My decisions:\n${lines.join('\n')}`) }, icon('message'), 'Give them to Claude'))))
  }
  const change = (one, fields) => {
    const was = tickets.get(String(one.id)) ?? one
    const log = fields.state && fields.state !== ticketOf(was).state ? { log: [...(was.log ?? []), [Date.now(), fields.state]] } : {}
    const next = { ...(OLD[was.state] && { state: OLD[was.state], you: true }), ...fields, ...log, edited: Date.now() }
    tickets.set(String(one.id), { ...was, ...next })
    draw()

    return write(`tickets/${one.id}`, next)
  }
  const addTicket = (title, project, page, more = {}) => {
    // Numbers given here start far from the ones given on the computer, so two made at once never meet.
    const id = Math.max(100000, ...[...tickets.values()].map(one => one.id)) + 1
    const one = { id, title: title.slice(0, 120), state: 'ready', you: true, note: '', group: project === ALL ? '' : project, ...(page && page !== 'Board' && { page }), due: '', at: Date.now(), log: [[Date.now(), 'ready']], edited: Date.now(), ...more }
    tickets.set(String(id), one)
    draw()

    return write(`tickets/${id}`, one, 'set')
  }
  const savePlan = next => {
    plan = { projects: plan.projects ?? [], lists: plan.lists ?? [], ...next, edited: Date.now() }
    write('planner/plan', { projects: plan.projects, lists: plan.lists, edited: plan.edited }, 'set')
  }
  // Speaking instead of typing: Claude's dictation writes into the box its microphone stands beside.
  let voice = null
  let ear = null
  const micLook = on => [icon(on ? 'player-stop' : 'microphone'), on && 'Stop']
  const paintMics = () => document.querySelectorAll('.mic').forEach(n => { const on = ear?.id === n.dataset.for; n.setAttribute('aria-pressed', String(on)); n.replaceChildren(...micLook(on).filter(Boolean)) })
  const quiet = () => { if (ear) { ear = null; paintMics(); voice.stop().catch(() => undefined) } }
  const spoken = (text, settled) => {
    const field = ear && [...document.querySelectorAll(`[id="${ear.id}"]`)].pop()
    if (!field) return quiet()
    if (field.value !== ear.shown) ear.base = field.value
    const all = [ear.base.trimEnd(), text.trim()].filter(Boolean).join(' ')
    ear.shown = field.maxLength > 0 ? all.slice(0, field.maxLength) : all
    if (settled) ear.base = ear.shown
    field.value = ear.shown
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const hush = () => { ear = null; paintMics(); if (waiting) refresh() }
  const talkInto = id => {
    if (ear?.id === id) return void voice.stop().then(hush, hush)
    const value = [...document.querySelectorAll(`[id="${id}"]`)].pop()?.value ?? ''
    const going = !!ear
    ear = { id, base: value, shown: value }
    paintMics()
    if (!going) voice.start().catch(error => {
      hush()
      if (error?.code !== 'not_granted') return toast('The microphone did not start. Press it again.')
      voice = null
      document.querySelectorAll('.mic').forEach(n => n.remove())
      toast('The microphone is not allowed here, so type instead.')
    })
  }
  const mic = (id, label) => voice && el('button', { class: 'sc-btn xs mic', type: 'button', 'data-for': id, 'aria-label': `Speak: ${label}`, title: 'Speak instead of typing', 'aria-pressed': String(ear?.id === id), onclick: e => { e.preventDefault(); e.stopPropagation(); talkInto(id) } }, micLook(ear?.id === id))
  const listen = async () => {
    const found = await window.claude?.use?.('dictation')
    if (!found) return
    voice = found
    voice.onPartial(({ text }) => spoken(text))
    voice.onFinal(({ text }) => spoken(text, true))
    voice.onState(({ state: now }) => { if (now === 'idle' && ear) hush() })
    document.addEventListener('submit', quiet, true)
    refresh()
  }
  // A small box that asks for a name in place, for a new project or a new ticket page.
  const namer = (kind, label, hint, done) => {
    if (state.naming !== kind) return el('button', { class: 'proj', onclick: e => { e.stopPropagation(); state.naming = kind; draw() } }, icon('plus'), el('span', {}, label))
    const input = el('input', { id: `name-${kind}`, placeholder: hint, 'aria-label': hint })
    input.onkeydown = e => { if (e.key === 'Escape') { state.naming = ''; draw() } }
    setTimeout(() => input.focus())

    return el('form', { class: 'ask', onclick: e => e.stopPropagation(), onsubmit: e => { e.preventDefault(); const name = input.value.trim().slice(0, 60); state.naming = ''; if (name) done(name); else draw() } }, input, mic(`name-${kind}`, hint), el('button', { class: 'sc-btn solid xs' }, 'Add'))
  }
  const whoOf = p => p.who ?? (/^claude\b|\((claude|agent)[^)]*\)\s*$/i.test(p.text) ? 'claude' : 'you')
  // What a ticket still needs from the reader, in words.
  const needs = t => {
    const decide = (t.decisions ?? []).filter(one => !one.answer).length
    const act = (t.points ?? []).filter(p => !p.done && whoOf(p) === 'you').length
    return [decide && `${decide} to decide`, act && `${act} to do`].filter(Boolean).join(', ')
  }
  // A step's own page: opened beside the planner, so the step can be done at once.
  const openLink = (p, name = 'Open') => /^https?:\/\//i.test(p?.link ?? '') && el('a', { class: 'sc-btn xs open', href: p.link, target: '_blank', rel: 'noopener noreferrer', title: p.link, 'aria-label': `Open the page for: ${p.text}`, onpointerdown: e => e.stopPropagation(), onclick: e => e.stopPropagation(), onkeydown: e => e.stopPropagation() }, name, icon('external-link'))
  const nextLink = t => (t.you && t.state !== 'done' ? (t.points ?? []).find(p => !p.done && p.link && whoOf(p) === 'you') : undefined)
  const steps = t => (t.points?.length > 0 ? `${t.points.filter(p => p.done).length} of ${t.points.length}` : '')

  const projectButton = p => el('button', { class: 'proj', 'aria-current': String(here().project === p), onclick: () => go(p) },
    icon(p === ALL ? 'stack-2' : 'folder'), el('span', {}, p),
    youCount(p) ? el('span', { class: 'sc-badge danger num end', title: `${youCount(p)} waiting on you` }, String(youCount(p))) : el('span', { class: 'sc-badge num end' }, String(inProject(p).length)))
  const newProject = () => namer('project', 'New project', 'Name of the project', name => { if (!projects().some(one => same(one, name))) savePlan({ projects: [...(plan.projects ?? []), name] }); go(name) })
  // The sheet follows the computer until one is picked here; the pick is kept in this browser.
  const root = document.documentElement
  let sheet = (() => { try { return localStorage.getItem('sheet') } catch { return null } })()
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches)
  const lay = () => { if (sheet && root.dataset.theme !== sheet) root.dataset.theme = sheet }
  const pick = name => {
    sheet = name
    try { localStorage.setItem('sheet', name) } catch { /* it holds until the page is closed */ }
    lay()
  }
  lay()
  const sheets = () => el('div', { class: 'pair sheets', role: 'group', 'aria-label': 'Theme' }, [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']].map(([id, name, mark]) => el('button', { class: 'sc-btn xs', 'data-sheet': id, 'aria-pressed': String(isDark() === (id === 'dark')), onclick: () => pick(id) }, icon(mark), name)))
  const drawLeft = () => put(left, el('div', { class: 'label' }, 'Projects'), projects().map(projectButton), newProject(), sheets())

  // A card is dragged to another stage, or pressed to open it beside the board.
  const dragAble = (card, t) => {
    card.onpointerdown = down => {
      if (down.button !== 0 || down.target.closest('.sc-badge.danger')) return
      let ghost
      let over
      const start = [down.clientX, down.clientY]
      const target = (x, y) => document.elementsFromPoint(x, y).find(n => n.matches?.('.col,.chips .sc-btn'))
      const move = e => {
        if (!ghost && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return
        if (!ghost) {
          ghost = card.cloneNode(true)
          ghost.classList.add('ghost')
          document.body.append(ghost)
          card.classList.add('dragging')
        }
        ghost.style.left = `${e.clientX - 20}px`
        ghost.style.top = `${e.clientY - 16}px`
        const now = target(e.clientX, e.clientY)
        if (now !== over) {
          over?.classList.remove('over')
          now?.classList.add('over')
          over = now
        }
      }
      const up = () => {
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
        if (!ghost) return openPeek(t)
        ghost.remove()
        card.classList.remove('dragging')
        over?.classList.remove('over')
        const to = over?.dataset.stage
        if (to && to !== t.state) {
          change(t, { state: to })
          toast(`Moved to ${STAGES.find(s => s[0] === to)[1]}`)
        } else draw()
      }
      addEventListener('pointermove', move)
      addEventListener('pointerup', up)
    }
    card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPeek(t) } }
  }
  const cardOf = (t, project) => {
    const done = t.points?.filter(p => p.done).length ?? 0
    const card = el('div', { class: 'sc-card card', 'data-ticket': t.id, tabindex: 0, role: 'button', 'aria-label': t.title },
      el('span', { class: 't' }, t.title),
      ((t.you && t.state !== 'done') || (project === ALL && t.group)) && el('span', { class: 'meta' },
        t.you && t.state !== 'done' && youBadge(e => { e.stopPropagation(); openPeek(t, true) }),
        t.you && t.state !== 'done' && needs(t) && el('span', { class: 'needs' }, needs(t)),
        project === ALL && t.group && el('span', { class: 'sc-badge' }, t.group)),
      nextLink(t) && el('span', { class: 'do' }, el('span', {}, nextLink(t).text), openLink(nextLink(t))),
      t.points?.length > 0 && el('span', { class: 'steps' }, el('span', { class: 'sc-bar', style: `--c:var(${LOOK[t.state][2]})` }, el('b', { style: `width:${Math.round(done / t.points.length * 100)}%` })), `${done} of ${t.points.length}`))
    dragAble(card, t)

    return card
  }
  const columnOf = ([stage, name], list, project) => {
    const mine = list.filter(t => t.state === stage)
    const shown = stage === 'done' && !state.doneAll ? mine.slice(-4).reverse() : mine
    return el('section', { class: `col${state.stage === stage ? ' shown' : ''}`, 'data-stage': stage, 'aria-label': name },
      el('div', { class: 'colhead' }, stageBadge(stage, name), el('span', { class: 'sc-badge num' }, String(mine.length))),
      shown.map(t => cardOf(t, project)),
      !mine.length && el('div', { class: 'more', style: 'display:flex;align-items:center;justify-content:center' }, `Nothing in ${name}`),
      stage === 'done' && mine.length > 4 && el('button', { class: 'more', onclick: () => { state.doneAll = !state.doneAll; draw() } }, state.doneAll ? 'Show fewer' : `Show all ${mine.length}`))
  }
  const credit = () => el('div', { class: 'credit' }, 'Scaffolding Components · ', el('a', { href: 'https://scaffolding.one', target: '_blank', rel: 'noopener noreferrer' }, 'scaffolding.one'))
  const crumbOf = (project, page) => el('div', { class: 'crumb' }, el('button', { onclick: () => go(ALL) }, 'Scaffolding Blueprint'), project !== ALL && [icon('chevron-right'), el('button', { onclick: () => go(project) }, project)], icon('chevron-right'), el('span', {}, page))

  const adder = (project, page) => {
    if (!state.adding) return el('button', { class: 'sc-btn xs', onclick: () => { state.adding = true; draw() } }, icon('plus'), 'New ticket')
    const input = el('input', { id: 'add-ticket', placeholder: 'What needs doing', 'aria-label': 'What needs doing' })
    input.onkeydown = e => { if (e.key === 'Escape') { state.adding = false; draw() } }
    setTimeout(() => input.focus())

    return el('form', { class: 'ask', onsubmit: e => { e.preventDefault(); const title = input.value.trim(); state.adding = false; if (title) addTicket(title, project, page); else draw() } }, input, mic('add-ticket', 'What needs doing'), el('button', { class: 'sc-btn solid xs' }, 'Add'))
  }
  const boardPage = (project, page) => {
    const list = inProject(project).filter(t => (page === 'Board' ? !t.page || project === ALL || !listsOf(project).some(name => same(name, t.page)) : same(t.page ?? '', page)))
    if (!state.stage) state.stage = (STAGES.find(([s]) => list.some(t => t.state === s)) ?? STAGES[0])[0]
    const chips = el('div', { class: 'chips', role: 'tablist', 'aria-label': 'Stages' }, STAGES.map(([s, n]) => el('button', { class: 'sc-btn xs', 'data-stage': s, role: 'tab', 'aria-pressed': String(state.stage === s), onclick: () => { state.stage = s; draw() } }, icon(LOOK[s][1].slice(3)), n, ` ${list.filter(t => t.state === s).length}`)))

    return [el('div', { class: 'drawhead' }, page === 'Board' && views(project, page), adder(project, page)), chips, el('div', { class: 'board' }, STAGES.map(s => columnOf(s, list, project)))]
  }

  // The values drawings read: the ones Claude keeps, and what the tickets say of themselves.
  const valuesNow = () => {
    const all = Object.fromEntries(Object.entries(points).map(([name, one]) => [name, one.value]))
    for (const t of allTickets()) {
      all[`ticket.${t.id}.state`] = t.state
      all[`ticket.${t.id}.title`] = t.title
      all[`ticket.${t.id}.steps`] = steps(t) || 'no steps'
    }
    for (const p of projects()) {
      const [list, name] = [inProject(p), p === ALL ? 'all' : slug(p)]
      for (const [s] of STAGES) all[`count.${name}.${s}`] = list.filter(t => t.state === s).length
      all[`count.${name}.open`] = list.filter(t => t.state !== 'done').length
      all[`count.${name}.you`] = youCount(p)
    }

    return all
  }
  let told = ''
  const feed = (always = false) => {
    if (!frame?.contentWindow) return
    const values = valuesNow()
    const now = JSON.stringify(values)
    if (!always && now === told) return
    told = now
    frame.contentWindow.postMessage({ points: values }, '*')
  }
  // Which drawings show a value, by the names written in their code.
  const usedIn = name => {
    const seen = []
    for (const p of projects()) for (const d of diagramsOf(p)) if (d.versions[0].code.toLowerCase().split(/data-point=["']|\{\{\s*/).slice(1).some(rest => rest.match(/^[\w.-]+/)?.[0] === name)) seen.push(d.versions[0])

    return seen
  }
  const pointsPage = () => {
    const all = Object.entries(points).sort(([, a], [, b]) => b.at - a.at)
    if (!all.length) return el('p', { class: 'empty' }, 'No live values yet. Ask Claude to keep a number or a stage live in a diagram.')

    return el('div', { class: 'points' }, all.map(([name, one]) => el('div', { class: 'point' },
      el('b', {}, one.about || name), el('span', { class: 'now' }, LOOK[one.value] ? stageBadge(one.value, nameOf(one.value)) : String(one.value)),
      el('small', {}, `${name}, changed ${clock(one.at)}`),
      el('span', { class: 'meta' }, usedIn(name).map(d => el('button', { class: 'sc-badge', onclick: () => go(d.project, d.page) }, icon('chart-dots-3'), d.page))))))
  }

  // A drawing runs in a sealed frame of its own, on the same sheet as the panel, day or night, and is loaded again only when it changes.
  const SHELL = JSON.parse(document.getElementById('shell').textContent)
  const dress = () => {
    lay()
    document.querySelectorAll('[data-sheet]').forEach(n => n.setAttribute('aria-pressed', String(isDark() === (n.dataset.sheet === 'dark'))))
    for (const one of [frame, ...picsNow()]) one?.contentWindow?.postMessage({ theme: isDark() ? 'dark' : 'light' }, '*')
  }
  // A diagram that carries its data opens in solid lines, unless the screen is narrow or it has too many parts to read so;
  // Flat shows it as it was drawn in the chat, and what is pressed holds for the next diagram.
  const view = (solid, pressed = true) => {
    if (pressed) state.flat = !solid
    if (solid && frame) frame.style.height = `${Math.max(400, innerHeight - 150)}px`
    frame?.contentWindow?.postMessage({ solid, high: innerHeight - 236 }, '*')
  }
  const pageOf = one => (SOLID.test(one.code) ? SHELL.page.replace('</body>', () => `<script>${SHELL.solid}<\/script></body>`) : SHELL.page).split('%%CODE%%').join(one.code).split('"%%EDITS%%"').join(JSON.stringify(one.edits ?? {}).replace(/</g, '\\u003c'))
  // The option cards a diagram draws, one for each choice of a decision, or none when it does not draw them all. Also run inside the diagram's frame.
  const drawnIn = (root, options) => {
    const plain = n => n.textContent.replace(/\s+/g, ' ').trim().toLowerCase()
    const all = [...root.querySelectorAll('*')].filter(n => !n.closest('.sc-decide,svg,script,style') && plain(n).length > 0 && plain(n).length < 120)
    const titles = options.map(name => {
      const full = name.replace(/\s+/g, ' ').trim().toLowerCase()
      const has = test => all.filter(n => test(plain(n)) && ![...n.children].some(child => test(plain(child))))
      const found = [has(text => text === full), has(text => text.length > 3 && full.startsWith(`${text} `))].find(each => each.length)

      return found?.length === 1 ? found[0] : null
    })
    if (titles.length < 2 || titles.includes(null) || new Set(titles).size < titles.length) return []
    let around = titles[0]
    while (around && !titles.every(n => n !== around && around.contains(n))) around = around.parentElement
    const cards = titles.map(n => [...(around?.children ?? [])].find(child => child.contains(n)))

    return new Set(cards).size === cards.length && !cards.some(card => !card || (card.querySelector('a,button,input,select,textarea') && card.querySelectorAll('a,button,input,select,textarea').length > 1)) ? cards : []
  }
  const drawsChoices = (code, options) => drawnIn(new DOMParser().parseFromString(code, 'text/html'), options).length > 0
  // Those cards are buttons: a press goes to the page, and the page says which one is the answer.
  const PRESS = `<style>[data-sc-pick]{cursor:pointer}[data-sc-pick]:hover{background:var(--bg-neutral)}[data-sc-pick]:focus-visible{outline:2px solid var(--fill-accent);outline-offset:2px}[data-sc-pick][aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--fill-accent);background:var(--bg-accent)}</style><script>(function(){var drawnIn=${drawnIn};addEventListener('message',function(e){if(e.source!==parent||!e.data||!Array.isArray(e.data.asks))return;e.data.asks.forEach(function(ask,at){drawnIn(document.getElementById('sc-d'),ask.options).forEach(function(card,i){if(!card.dataset.scPick){if(card.tagName!=='BUTTON'){card.tabIndex=0;card.setAttribute('role','button')}card.dataset.scPick='yes';var press=function(ev){if(document.documentElement.classList.contains('sc-editing')||(ev.type==='keydown'&&ev.key!=='Enter'&&ev.key!==' '))return;ev.preventDefault();ev.stopImmediatePropagation();parent.postMessage({pick:[at,i]},'*')};card.addEventListener('click',press,true);card.addEventListener('keydown',press,true)}card.setAttribute('aria-pressed',String(ask.options[i]===ask.picked))})})})})()<\/script>`
  // Beside the plain list, the diagram's own answer buttons would be the same choices twice.
  const NO_ASK = '<style>#sc-d button[onclick*="sendPrompt("]{display:none!important}</style>'
  const tellAsks = (made, asks) => made.contentWindow?.postMessage({ asks: asks.map(({ one }) => ({ options: one.options ?? [], picked: pickOf(one) })) }, '*')
  const pressed = (asks, pick) => {
    const { t, one, i } = asks[pick?.[0]] ?? {}
    const name = one?.options?.[pick[1]]
    if (name) decide(t, i, pickOf(one) === name ? '' : name, saidOf(one))
  }
  const openHere = () => {
    const { project, page } = here()
    const d = diagramsOf(project).find(one => same(one.page, page))
    return d ? askedUnder(d.versions.find(one => one.id === state.shown) ?? d.versions[0], d) : []
  }
  const openOn = pic => (allTickets().find(t => String(t.id) === pic.dataset.ticket)?.decisions ?? []).map((one, i) => ({ t: allTickets().find(t => String(t.id) === pic.dataset.ticket), one, i }))
  const frameFor = one => {
    const mark = `${one.id}@${one.stamp}`
    if (frame?.dataset.mark === mark) return frame
    const made = el('iframe', { class: 'frame', sandbox: 'allow-scripts', title: 'Diagram', 'data-mark': mark, onload: () => { dress(); feed(true); tellAsks(made, openHere()) } })
    made.style.height = '420px'
    made.srcdoc = pageOf(one).replace('</body>', () => `${PRESS}</body>`)

    return made
  }
  // The diagram of a decision, shown flat in the same card as its choices. A choice pressed in it is pressed in the box; one the box does not have is added as a message.
  const picsNow = () => [...main.querySelectorAll('iframe.pic')]
  const tall = new Map()
  const heldBy = t => diagramsFor(t).filter(d => holds(d, t)).sort((a, b) => b.versions[0].made - a.versions[0].made)
  const picFor = (d, plain) => {
    const one = d.versions[0]
    const mark = `${one.id}@${one.stamp}`
    const made = el('iframe', { class: 'frame pic', sandbox: 'allow-scripts', loading: 'lazy', title: d.page, 'data-mark': mark, onload: () => { dress(); made.contentWindow?.postMessage({ points: valuesNow() }, '*'); tellAsks(made, openOn(made)) } })
    made.style.height = `${tall.get(mark) ?? 320}px`
    made.srcdoc = pageOf(one).replace('</body>', () => `${PRESS}${plain ? NO_ASK : ''}</body>`)

    return made
  }
  const fromPic = (pic, { height, say, pick }) => {
    if (pick) return pressed(openOn(pic), pick)
    if (height) {
      const high = Math.min(20000, Math.max(80, Number(height) || 0))
      tall.set(pic.dataset.mark, high)
      pic.style.height = `${high}px`
    }
    if (typeof say !== 'string') return
    const one = [...drawings.values()].find(each => `${each.id}@${each.stamp}` === pic.dataset.mark)
    const asked = one && askedIn(one.code, one.page).find(each => each.says?.includes(say))
    const name = asked ? asked.options[asked.says.indexOf(say)] : ''
    const t = allTickets().find(each => String(each.id) === pic.dataset.ticket)
    const i = name ? (t?.decisions ?? []).findIndex(each => each.options?.includes(name)) : -1
    if (i >= 0) decide(t, i, name, saidOf(t.decisions[i]))
    else if (asked && t?.decisions?.length === 1) decide(t, 0, pickOf(t.decisions[0]), [...saidOf(t.decisions[0]), say.slice(0, 1000)])
    else navigator.clipboard.writeText(say.slice(0, 2000)).then(() => toast('Copied. Paste it in the chat.'), () => toast(say.slice(0, 200)))
  }
  addEventListener('message', event => {
    const pic = picsNow().find(one => one.contentWindow === event.source)
    if (pic) return fromPic(pic, event.data ?? {})
    if (!frame || event.source !== frame.contentWindow) return
    const { height, say, solid, why, many, pick } = event.data ?? {}
    if (pick) return pressed(openHere(), pick)
    if (solid) {
      frame.dataset.solid = solid
      if (solid === 'ready') view(!state.flat && innerWidth > 760 && many <= 24, false)
      if (solid === 'no') toast(`Shown flat: ${String(why).slice(0, 120)}`)
      drawMain()
    }
    if (height) frame.style.height = `${Math.min(20000, Math.max(80, Number(height) || 0))}px`
    // A choice pressed inside the diagram is the same choice in the box under it.
    const { project, page } = here()
    const d = typeof say === 'string' && diagramsOf(project).find(one => same(one.page, page))
    const shown = d && (d.versions.find(one => one.id === state.shown) ?? d.versions[0])
    const from = shown && askedIn(shown.code, d.page).find(one => one.says?.includes(say))
    const name = from ? from.options[from.says.indexOf(say)] : ''
    const mine = name && askedUnder(shown, d).find(each => each.one.options?.includes(name))
    const only = from && !mine && askedUnder(shown, d)
    if (mine) decide(mine.t, mine.i, name, saidOf(mine.one))
    else if (only?.length === 1) decide(only[0].t, only[0].i, pickOf(only[0].one), [...saidOf(only[0].one), say.slice(0, 1000)])
    else if (typeof say === 'string') navigator.clipboard.writeText(say.slice(0, 2000)).then(() => toast('Copied. Paste it in the chat.'), () => toast(say.slice(0, 200)))
  })
  new MutationObserver(dress).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', dress)
  // Beside the chat in the browser panel the words go straight into the message box; in the Artifacts panel they are copied.
  const talk = text => window.claude?.chat ? window.claude.chat(text).then(() => toast('Added to the message box.'), () => toast('That did not reach the chat. Try again.')) : navigator.clipboard.writeText(text).then(() => toast('Copied. Paste it in the chat and go on from there.'), () => toast(`Say in the chat: ${text}`))
  const diagramHead = d => {
    const one = d.versions.find(each => each.id === state.shown) ?? d.versions[0]
    const when = each => new Date(each.made).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    const ids = d.versions.map(v => v.id)
    const linked = allTickets().filter(t => (t.drawings ?? []).some(id => ids.includes(id)))
    const open = askedUnder(one, d).filter(each => !each.one.answer).length

    return [one, el('div', { class: 'drawhead' },
      d.versions.length > 1 ? el('select', { id: 'version', 'aria-label': 'Versions', onchange: e => { state.shown = e.target.value; draw() } }, d.versions.map((each, at) => el('option', { value: each.id, selected: each === one }, at ? when(each) : `Newest, ${when(each)}`))) : el('span', { class: 'sc-badge' }, icon('clock'), when(one)),
      open > 0 && el('button', { class: 'sc-badge danger', onclick: () => document.getElementById('answers')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, icon('help-circle'), `${open} to decide`),
      linked.map(t => el('button', { class: 'sc-badge', onclick: () => openPeek(t) }, icon('ticket'), t.title)),
      ['on', 'off'].includes(frame?.dataset.solid) && frame.dataset.mark === `${one.id}@${one.stamp}` && el('span', { class: 'pair', role: 'group', 'aria-label': 'View' }, [['Solid', 'on'], ['Flat', 'off']].map(([name, at]) => el('button', { class: 'sc-btn xs', 'aria-pressed': String(frame.dataset.solid === at), onclick: () => view(at === 'on') }, name))),
      el('button', { class: 'sc-btn xs', onclick: () => talk(`About the diagram "${d.page}": `) }, icon('message'), 'Talk about it'),
      state.sure === one.id
        ? [el('span', { class: 'sc-badge danger' }, d.versions.length > 1 ? 'Delete this version? Save a copy first?' : 'Delete this diagram? Save a copy first?'), el('button', { class: 'sc-btn solid xs', onclick: () => saveCopy(one, d).then(saved => saved && forget(one, d, true)) }, icon('download'), 'Save, then delete'), el('button', { class: 'sc-btn danger xs', onclick: () => forget(one, d) }, icon('trash'), 'Delete'), el('button', { class: 'sc-btn xs', onclick: () => { state.sure = ''; draw() } }, 'Cancel')]
        : el('button', { class: 'sc-btn danger xs', onclick: () => { state.sure = one.id; draw() } }, icon('trash'), 'Delete'))]
  }

  // A copy for the person's Downloads folder: one page that opens in any browser, with its pictures and controls inside it.
  const saveCopy = async (one, d) => {
    const filename = `${`${here().project} ${d.page}`.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 80) || 'Diagram'}.html`
    const data = pageOf(one).replace('window.scPoints={}', () => `window.scPoints=${JSON.stringify(valuesNow()).replace(/</g, '\\u003c')}`)
    try {
      const downloads = await window.claude?.use?.('downloads')
      if (downloads) await downloads.save({ filename, data })
      else {
        const href = URL.createObjectURL(new Blob([data], { type: 'text/html' }))
        el('a', { href, download: filename }).click()
        setTimeout(() => URL.revokeObjectURL(href), 10000)
      }

      return true
    } catch {
      toast('It was not saved, so nothing was deleted.')

      return false
    }
  }
  // A diagram is put aside on the computer, where Claude can bring it back; the request waits here until the mod reads it.
  const forget = (one, d, saved = false) => {
    state.sure = ''
    state.shown = ''
    const key = [...drawings].find(([, each]) => each === one)?.[0]
    if (key) drawings.delete(key)
    write(`requests/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, { delete: one.id, at: Date.now() }, 'set')
    toast(saved ? 'Saved to your Downloads folder, and deleted here.' : 'Deleted. Ask Claude to bring it back if you need it.')
    if (d.versions.length > 1) draw()
    else go(here().project)
  }
  // The bubble stays on the page while its tickets change: it is only told what is new.
  let ball
  const moved = () => { try { return JSON.parse(localStorage.getItem('bubble')) ?? {} } catch { return {} } }
  const bubbleOf = () => {
    const open = allTickets().filter(one => one.state !== 'done')
    const names = [...projects().filter(one => one !== ALL), '']
    return names.map(name => ({ name: name || 'No project', tickets: open.filter(one => (name ? same(one.group, name) : !one.group)).map(t => ({ id: t.id, title: t.title, stage: t.state, ink: t.you ? '--text-danger' : LOOK[t.state][2], you: !!t.you, decide: toDecide(t).length })) }))
  }
  const bubble = () => {
    const probe = el('i', { hidden: true })
    const tip = el('div', { class: 'bubtip', role: 'status', hidden: true })
    const stage = el('div', { class: 'bubstage' }, probe, tip,
      el('div', { class: 'bubtools' }, [['home', 'All of it', () => ball.home()], ['plus', 'Closer', () => ball.zoom(1.4)], ['minus', 'Farther', () => ball.zoom(1 / 1.4)]].map(([mark, name, run]) => el('button', { class: 'sc-btn xs icon', title: name, 'aria-label': name, onclick: run }, icon(mark)))))
    ball = TicketBubble(stage, {
      colour: name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color },
      tip: (t, x, y) => {
        tip.hidden = !t
        if (!t) return
        put(tip, el('b', {}, t.title), el('span', {}, `${nameOf(t.stage)}${t.decide ? `, ${t.decide} to decide` : ''}${t.you ? ', waiting on you' : ''}`))
        tip.style.left = `${Math.min(Math.max(8, x + 14), Math.max(8, stage.clientWidth - tip.offsetWidth - 8))}px`
        tip.style.top = `${y + 18 + tip.offsetHeight > stage.clientHeight ? y - tip.offsetHeight - 10 : y + 18}px`
      },
      pick: id => openPeek({ id }),
      open: () => drawPeek(),
      leave: () => stage.querySelector('.bubin')?.remove(),
      kept: moved,
      keep: all => { try { localStorage.setItem('bubble', JSON.stringify(all)) } catch { /* they go back to their places */ } },
    })
    ball.stage = stage
    window.scBubble = ball

    return [el('div', { class: 'drawhead' }, views(ALL, 'Bubble'), STAGES.slice(0, 5).map(([s, n]) => stageBadge(s, n)), youBadge()), stage,
      el('p', { class: 'bubhow' }, matchMedia('(pointer: coarse)').matches ? 'One finger turns it, two move and zoom. Tap a project to go in, tap a ticket to open it, or drag a ticket somewhere else.' : 'Drag to move, right drag or Shift to turn, wheel to zoom. Press a project to go in, press a ticket to open it, or drag a ticket somewhere else. A small red ball is a decision to make.')]
  }

  // Every question still open, on one page. One answered on this visit stays where it is until the page is left.
  const toDecide = t => (t.decisions ?? []).filter(one => !one.answer)
  const keyOf = (t, one) => `${t.id ?? t.title} ${one.ask}`
  // An answer is the choice that was pressed, the messages added to it, or both.
  const pickOf = one => ((one.options ?? []).includes(one.answer) ? one.answer : '')
  const saidOf = one => one.said ?? (one.answer && !pickOf(one) ? [one.answer] : [])
  const wordsOf = one => [pickOf(one), ...saidOf(one)].filter(Boolean).join(' / ')
  const decide = (t, i, picked, said) => {
    const answer = picked || said.join(' / ')
    const key = keyOf(t, t.decisions[i])
    state.made.set(key, true)
    state.typed.delete(key)
    const focus = document.activeElement?.id
    const decisions = t.decisions.map((each, at) => (at === i ? { ...each, answer, said } : each))
    // A decision that only stood in a diagram gets a ticket of its own with its first answer.
    ;(t.id ? change(t, { decisions }) : addTicket(t.title, t.group, '', { you: false, decisions, drawings: t.drawings })).then(yes => yes && toast(answer ? 'Saved. Claude has it.' : 'Cleared.'))
    if (focus) document.getElementById(focus)?.focus({ preventScroll: true })
  }
  // A diagram that draws the choices itself takes the place of the plain list.
  const decisionBox = (t, one, i, { over, bare, drawn } = {}) => {
    const key = keyOf(t, one)
    const id = `d-${t.id ?? t.key}-${i}`
    const picked = pickOf(one)
    const said = saidOf(one)
    const typed = el('input', { id: `${id}-own`, type: 'text', maxlength: 1000, placeholder: one.answer ? 'Add another message' : 'Or type your own answer', 'aria-label': `Your own answer to: ${one.ask}` })
    typed.value = state.typed.get(key) ?? ''
    const send = el('button', { class: 'sc-btn xs', id: `${id}-save`, disabled: !typed.value.trim() }, 'Add')
    typed.oninput = () => { if (typed.value) state.typed.set(key, typed.value); else state.typed.delete(key); send.disabled = !typed.value.trim() }

    return el('div', { class: `decide${one.answer ? ' made' : ''}`, 'data-ticket': t.id, role: 'group', 'aria-label': one.ask }, over,
      !bare && askOf(t, one),
      drawn ? el('p', { class: 'why' }, picked ? `Your choice: ${picked}` : 'Press a choice in the drawing.') : (one.options ?? []).map((name, at) => el('button', { class: 'choice', id: `${id}-${at}`, 'aria-pressed': String(picked === name), onclick: () => decide(t, i, picked === name ? '' : name, said) },
        icon(picked === name ? 'circle-check' : 'circle'), el('span', {}, name), one.pick === name && el('span', { class: 'sc-badge accent' }, 'Recommended'))),
      said.map((words, at) => el('div', { class: 'said' }, icon('message'), el('span', {}, words), el('button', { class: 'sc-btn danger xs', 'aria-label': `Delete the message: ${words}`, title: 'Delete this message', onclick: () => decide(t, i, picked, said.filter((_, n) => n !== at)) }, icon('x')))),
      el('form', { class: 'own', onsubmit: e => { e.preventDefault(); const text = typed.value.trim(); if (text) decide(t, i, picked, [...said, text]) } }, typed, mic(`${id}-own`, one.ask), send))
  }
  const askOf = (t, one) => [el('b', {}, one.ask), one.why && el('span', { class: 'why' }, linked(one.why, t.id))]
  // The decisions a diagram asks for: the ones its code names (.sc-decide), else the buttons of a card that recommends one.
  const words = n => (n?.textContent ?? '').replace(/[\u2190-\u21ff\u2900-\u297f]/g, '').replace(/\s+/g, ' ').trim()
  const askedIn = (code, page) => {
    const at = new DOMParser().parseFromString(code, 'text/html')
    const forms = [...at.querySelectorAll('.sc-decide[data-ask]')].map(form => ({ ask: form.dataset.ask, why: form.dataset.why ?? '', options: [...form.querySelectorAll('button[aria-pressed]')].map(words).filter(Boolean), pick: form.dataset.pick }))
    if (forms.length) return forms
    const buttons = /recommended/i.test(at.body.textContent) ? [...at.querySelectorAll('button[onclick*="sendPrompt("]')].map(n => ({ n, name: words(n), says: n.getAttribute('onclick').match(/sendPrompt\(\s*(['"`])((?:\\.|(?!\1).)*)\1/)?.[2].replace(/\\(.)/g, '$1') ?? '' })).filter(one => one.says && !/^(talk|tell me|explain|show me|say more|why)\b/i.test(one.name)) : []
    if (!buttons.length || buttons.length > 6) return []
    const twice = new Set(buttons.map(one => one.name)).size < buttons.length
    const nameOf = one => (twice ? one.says : one.name).slice(0, 120)

    return [{ ask: page, why: '', options: buttons.map(nameOf), pick: buttons.filter(one => one.n.matches('.solid')).map(nameOf)[0], says: buttons.map(one => one.says) }]
  }
  // What is to be answered under a diagram: the decisions of the tickets it belongs to, and those only it asks for.
  const askedUnder = (one, d) => {
    const linked = allTickets().filter(t => (t.drawings ?? []).some(id => d.versions.some(v => v.id === id)))
    const known = linked.flatMap(t => t.decisions ?? [])
    const own = askedIn(one.code, d.page).filter(each => !known.some(was => was.ask === each.ask || (was.options ?? []).some(name => each.options.includes(name))))
    const draft = { title: d.page, group: one.project, drawings: [one.id], decisions: own }

    return [...linked.filter(t => t.state !== 'done').flatMap(t => (t.decisions ?? []).map((each, i) => ({ t, one: each, i }))), ...own.map((each, i) => ({ t: { ...draft, title: own.length > 1 ? each.ask : d.page, decisions: [each] }, one: each, i: 0, at: i }))]
  }
  const answersUnder = (one, d) => {
    const asked = askedUnder(one, d)

    return el('section', { class: 'sect answers', id: 'answers', hidden: !asked.length }, el('h2', { class: 'grouphead' }, asked.length > 1 ? 'Your decisions' : 'Your decision'),
      el('div', { class: 'decides' }, asked.map(({ t, one: each, i, at }) => decisionBox(t.id ? t : { ...t, key: `new${at}` }, each, i, { over: t.id && el('button', { class: 'onticket', onclick: () => openPeek(t) }, `#${t.id} ${t.title}`, icon('chevron-right')) }))))
  }
  // The tickets a diagram goes with, and the other diagrams of those tickets.
  const relatedTo = (d, project) => {
    const mine = ticketsFor(d)
    const others = [...new Map(mine.slice(0, 20).flatMap(diagramsFor).map(one => [`${one.project}/${one.page}`, one])).values()].filter(one => !(same(one.page, d.page) && same(one.project, project)))

    return el('section', { class: 'sect answers', id: 'related', hidden: !mine.length }, el('h2', { class: 'grouphead' }, 'Goes with'),
      mine.slice(0, 12).map(t => el('button', { class: 'link', onclick: () => openPeek(t) }, stageBadge(t.state, nameOf(t.state)), ` #${t.id} ${t.title}`)),
      others.slice(0, 8).map(one => el('button', { class: 'link', onclick: () => go(one.project, one.page) }, icon(isDiagram(one) ? 'chart-dots-3' : 'file-text'), ' ', one.page)))
  }
  const decisionsPage = project => {
    const every = inProject(project).filter(t => t.state !== 'done').flatMap(t => (t.decisions ?? []).map((one, i) => ({ t, one, i, key: keyOf(t, one) })))
    const rows = every.filter(({ one, key }) => !one.answer || state.made.has(key) || state.answered)
    const old = every.filter(({ one }) => one.answer).length
    const left = rows.filter(({ one }) => !one.answer).length
    const groups = [...new Set(rows.map(({ t }) => t.group || 'No project'))].sort((a, b) => projects().indexOf(a) - projects().indexOf(b))
    const said = rows.filter(({ one, key }) => one.answer && state.made.has(key))
    // One card for each ticket: its question, its diagram and its choices. A diagram two tickets share is drawn once, on the first.
    const drawn = new Set()
    const cardsOf = list => [...new Set(list.map(({ t }) => t))].map(t => {
      const asked = list.filter(each => each.t === t)
      const d = heldBy(t).find(each => !drawn.has(each.versions[0].id))
      const one = asked.length === 1 && d && asked[0].one
      const inPic = one && drawsChoices(d.versions[0].code, one.options ?? []) && (!one.pick || /recommended/i.test(d.versions[0].code))
      const pic = d && picFor(d, !inPic)
      if (pic) { drawn.add(d.versions[0].id); pic.dataset.ticket = t.id }

      return el('article', { class: 'asked', 'data-ticket': t.id },
        el('div', { class: 'askhead' }, el('button', { class: 'onticket', onclick: () => openPeek(t) }, `#${t.id} ${t.title}`, icon('chevron-right')),
          diagramsFor(t).slice(0, 2).map(each => el('button', { class: 'onticket', onclick: () => go(each.project, each.page) }, icon('chart-dots-3'), each.page))),
        one && el('div', { class: 'question' }, askOf(t, one)), pic,
        asked.map(each => decisionBox(t, each.one, each.i, { bare: !!one, drawn: inPic })))
    })

    return [
      el('div', { class: 'drawhead' }, views(project, 'Decisions'), el('span', { class: 'sc-badge' }, icon('help-circle'), `${left} to decide`), said.length > 0 && el('span', { class: 'sc-badge success' }, icon('circle-check'), `${said.length} decided now`),
        said.length > 0 && el('button', { class: 'sc-btn solid xs', onclick: () => talk(['My decisions:', ...said.map(({ t, one }) => `#${t.id} ${one.ask} ${wordsOf(one)}`)].join('\n')) }, icon('message'), 'Copy for the chat'),
        old > 0 && el('button', { class: 'sc-btn xs', 'aria-pressed': String(!!state.answered), onclick: () => { state.answered = !state.answered; draw() } }, icon('history'), `Answered ${old}`)),
      !rows.length && el('p', { class: 'empty' }, 'Nothing to decide.'),
      groups.map(name => el('section', { class: 'sect' }, project === ALL && el('h2', { class: 'grouphead' }, name),
        el('div', { class: 'decides' }, cardsOf(rows.filter(({ t }) => (t.group || 'No project') === name)))))]
  }

  // When each request came in, when it was worked on and when it was finished, from the times its ticket keeps.
  const MINUTE = 60000
  const HOUR = 60 * MINUTE
  const DAY = 24 * HOUR
  const SPANS = [['day', 'Today'], ['week', '7 days'], ['all', 'Everything']]
  const clock = at => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  const lasted = ms => (ms < HOUR ? `${Math.max(1, Math.round(ms / MINUTE))} min` : ms < DAY ? `${Math.round(ms / HOUR * 10) / 10} h` : `${Math.round(ms / DAY * 10) / 10} days`)
  const nameOf = s => STAGES.find(([id]) => id === s)[1]
  const historyOf = t => {
    const log = (t.log ?? []).map(([at, s]) => ({ at, stage: OLD[s] ?? s })).filter(one => LOOK[one.stage] && one.at > 0).sort((a, b) => a.at - b.at)
    if (!log.length) log.push({ at: t.at, stage: t.state })

    return log.map((one, i) => ({ ...one, to: log[i + 1]?.at ?? (one.stage === 'done' ? one.at : Math.max(one.at, Date.now())) }))
  }
  const views = (project, page) => el('span', { class: 'pair', role: 'group', 'aria-label': 'View' }, [['Board', 'layout-kanban'], ['Timeline', 'timeline'], ['Builds', 'hammer'], ['Decisions', 'help-circle'], ['Bubble', 'circles']].map(([name, mark]) => el('button', { class: 'sc-btn xs', 'aria-pressed': String(page === name), onclick: () => { if (name === 'Bubble' && project !== ALL) state.visit = project; go(name === 'Bubble' ? ALL : project, name) } }, icon(mark), name)))
  const ticksOf = (from, to) => {
    const step = to - from <= 1.5 * DAY ? 3 : 24 * Math.max(1, Math.ceil((to - from) / DAY / 8))
    const ticks = []
    const at = new Date(from)
    at.setHours(step < 24 ? Math.ceil((at.getHours() + 1) / 3) * 3 : 24, 0, 0, 0)
    while (at.getTime() < to - (to - from) * 0.04) {
      ticks.push([at.getTime(), at.toLocaleString(undefined, step < 24 ? { hour: 'numeric' } : { day: 'numeric', month: 'short' })])
      at.setHours(at.getHours() + step)
    }

    return ticks
  }
  const timelinePage = project => {
    const to = Date.now()
    const all = inProject(project).map(t => ({ t, log: historyOf(t) }))
    const midnight = new Date().setHours(0, 0, 0, 0)
    const from = state.span === 'day' ? midnight : state.span === 'week' ? midnight - 6 * DAY : Math.min(midnight, ...all.map(one => one.log[0].at))
    const seen = all.filter(one => one.log.some(each => each.at >= from)).sort((a, b) => b.log.at(-1).at - a.log.at(-1).at)
    const now = stage => all.filter(one => one.t.state === stage).length
    const rows = [...seen.filter(one => one.t.state === 'building'), ...seen.filter(one => one.t.state !== 'building')]
    const x = at => Math.min(100, Math.max(0, (at - from) / (to - from) * 100))
    const ticks = ticksOf(from, to)
    const lines = () => ticks.map(([at]) => el('i', { class: 'tl-line', style: `left:${x(at)}%` }))
    const row = ({ t, log }) => {
      const words = log.map((one, i) => `${i ? nameOf(one.stage) : `Asked, ${nameOf(one.stage).toLowerCase()}`} ${clock(one.at)}`).join('. ')
      const [end] = log.slice(-1)
      const took = end.stage === 'done' ? (end.at - log[0].at >= MINUTE ? `Done ${clock(end.at)}, after ${lasted(end.at - log[0].at)}` : `Done ${clock(end.at)}`) : `${nameOf(end.stage)} for ${lasted(to - end.at)}`
      return el('button', { class: 'tl-row', 'data-ticket': t.id, 'aria-label': `${t.title}. ${words}`, onclick: () => openPeek(t) },
        el('span', { class: 'tl-name' }, el('b', {}, t.title), el('small', {}, took)),
        el('span', { class: 'tl-track' }, lines(),
          log.filter(one => one.to >= from && one.stage !== 'done').map(one => el('span', { class: `tl-bar ${one.stage}`, style: `--c:var(${LOOK[one.stage][2]});left:${x(one.at)}%;width:${x(one.to) - x(one.at)}%`, title: `${nameOf(one.stage)}: ${clock(one.at)}, ${lasted(one.to - one.at)}` })),
          log[0].at >= from && el('span', { class: 'tl-dot', style: `left:${x(log[0].at)}%`, title: `Asked ${clock(log[0].at)}` }),
          end.stage === 'done' && end.at >= from && el('span', { class: 'tl-done', style: `left:${x(end.at)}%`, title: `Done ${clock(end.at)}` }, icon('circle-check'))))
    }
    const shown = state.rowsAll ? rows : rows.slice(0, 30)
    const count = (n, what) => el('span', { class: 'tl-count' }, el('b', {}, String(n)), ` ${what}`)

    return [
      el('div', { class: 'drawhead' }, views(project, 'Timeline'), el('span', { class: 'pair', role: 'group', 'aria-label': 'How far back' }, SPANS.map(([id, name]) => el('button', { class: 'sc-btn xs', 'aria-pressed': String(state.span === id), onclick: () => { state.span = id; state.rowsAll = false; draw() } }, name)))),
      el('div', { class: 'tl-counts' }, count(all.filter(one => one.log[0].at >= from).length, 'asked'), count(now('building'), 'being built now'), count(now('testing'), 'in testing now'), count(all.filter(one => one.t.state === 'done' && one.log.at(-1).at >= from).length, 'done')),
      el('div', { class: 'tl-key' }, el('span', {}, el('i', { class: 'tl-dot' }), 'Asked'), STAGES.map(([s, n]) => stageBadge(s, n))),
      !rows.length ? el('p', { class: 'empty' }, state.span === 'day' ? 'Nothing has changed today.' : 'Nothing has changed in this time.')
        : el('div', { class: 'tl' },
          el('div', { class: 'tl-row tl-axis', 'aria-hidden': 'true' }, el('span', { class: 'tl-name' }), el('span', { class: 'tl-track' }, ticks.map(([at, name]) => el('span', { style: `left:${x(at)}%` }, name)))),
          shown.map(row)),
      rows.length > shown.length && el('button', { class: 'more', onclick: () => { state.rowsAll = true; draw() } }, `Show all ${rows.length}`)]
  }
  setInterval(() => { if (!document.hidden && !state.peek && !state.menu && here().page === 'Timeline') refresh() }, MINUTE)

  // What the AI models build: each ticket from when its building began, with the time it has spent, and the agents and programs behind it.
  const timer = ms => {
    const all = Math.max(0, Math.floor(ms / 1000))
    const [d, h, m, s] = [Math.floor(all / 86400), Math.floor(all / 3600) % 24, Math.floor(all / 60) % 60, all % 60]
    const two = n => String(n).padStart(2, '0')

    return `${d ? `${d}d ` : ''}${d || h ? `${two(h)}:` : ''}${two(m)}:${two(s)}`
  }
  // A time that still runs counts on by itself; `had` is what was spent before now's stretch.
  const spent = (had, since) => (since ? el('time', { class: 'bld-time on', 'data-since': since - had }, timer(Date.now() - since + had)) : el('span', { class: 'bld-time' }, had >= 1000 ? timer(had) : '–'))
  const buildsPage = project => {
    const midnight = new Date().setHours(0, 0, 0, 0)
    const all = inProject(project).map(t => {
      const log = historyOf(t)
      const end = log.at(-1)
      const inStage = stage => log.filter(one => one.stage === stage)
      const of = stage => ({ had: inStage(stage).filter(one => one !== end).reduce((sum, one) => sum + one.to - one.at, 0), since: end.stage === stage ? end.at : 0 })
      const first = log.find(one => one.stage === 'building' || one.stage === 'testing')

      return first && { t, first: first.at, end, building: of('building'), testing: of('testing') }
    }).filter(Boolean)
    const from = state.span === 'day' ? midnight : state.span === 'week' ? midnight - 6 * DAY : 0
    const done = all.filter(one => one.t.state === 'done' && one.end.at >= from).sort((a, b) => b.end.at - a.end.at)
    const now = stage => all.filter(one => one.t.state === stage).sort((a, b) => b.end.at - a.end.at)
    const paused = all.filter(one => !['building', 'testing', 'done'].includes(one.t.state)).sort((a, b) => b.end.at - a.end.at)
    const known = done.map(one => one.building.had).filter(ms => ms >= MINUTE).sort((a, b) => a - b)
    const row = ({ t, first, end, building, testing }) => {
      const mine = (t.points ?? []).filter(one => one.who === 'claude')
      const ready = mine.filter(one => one.done).length
      const next = t.state !== 'done' && mine.find(one => !one.done)

      return el('button', { class: 'bld-row', 'data-ticket': t.id, onclick: () => openPeek(t) },
        el('span', { class: 'bld-name' }, el('b', {}, t.title), el('small', {}, [project === ALL && t.group, `Started ${clock(first)}`, t.state === 'done' && `Done ${clock(end.at)}`].filter(Boolean).join(' · ')), next && el('small', {}, `Next: ${next.text}`)),
        el('span', { class: 'bld-steps' }, mine.length > 0 && [el('span', { class: 'sc-bar', style: `--c:var(${LOOK[t.state][2]})` }, el('b', { style: `width:${Math.round(ready / mine.length * 100)}%` })), el('small', {}, `${ready} of ${mine.length} steps`)]),
        el('span', { class: 'bld-cell' }, el('small', {}, 'Building'), spent(building.had, building.since)),
        el('span', { class: 'bld-cell' }, el('small', {}, 'Testing'), spent(testing.had, testing.since)))
    }
    const part = (name, badge, rows, most = 6) => {
      const open = state.builds?.has(name)

      return rows.length > 0 && el('section', { class: 'sect bld' }, el('h2', { class: 'grouphead' }, badge, ` ${rows.length}`),
        el('div', { class: 'tl' }, (open ? rows : rows.slice(0, most)).map(one => (one.t ? row(one) : runRow(one)))),
        rows.length > most && el('button', { class: 'more', 'aria-expanded': String(!!open), onclick: () => { state.builds ??= new Set(); if (open) state.builds.delete(name); else state.builds.add(name); draw() } }, open ? 'Show fewer' : `Show all ${rows.length}`))
    }
    const RAN = { running: ['accent', 'progress', 'Running'], done: ['success', 'circle-check', 'Done'], failed: ['danger', 'alert-circle', 'Failed'], stopped: ['', 'player-stop', 'Stopped'] }
    const ticketOf = one => allTickets().find(t => t.id === one.ticket)
    const runRow = one => {
      const t = ticketOf(one)
      const [tone, mark, words] = RAN[one.state]

      return el('div', { class: 'bld-row bld-run' },
        el('span', { class: 'bld-name' }, el('b', {}, icon(one.kind === 'agent' ? 'robot' : 'terminal-2'), ` ${one.name}`), el('small', {}, [one.kind === 'agent' ? `Agent${one.model ? `, ${one.model}` : ''}` : 'Program', clock(one.from)].join(' · ')), t && el('button', { class: 'tref', onclick: () => openPeek(t) }, `#${t.id} ${t.title}`)),
        el('span', { class: 'bld-steps' }, el('span', { class: `sc-badge ${tone}` }, icon(mark), words)),
        el('span', { class: 'bld-cell' }, el('small', {}, 'Time'), one.state === 'running' ? spent(0, one.from) : spent(one.to ? Math.max(1000, one.to - one.from) : 0)))
    }
    const behind = runs.filter(one => project === ALL || same(ticketOf(one)?.group, project))
    const running = behind.filter(one => one.state === 'running')
    const ran = behind.filter(one => one.state !== 'running' && one.from >= from)
    const count = (n, what) => el('span', { class: 'tl-count' }, el('b', {}, String(n)), ` ${what}`)
    const badge = stage => stageBadge(stage, nameOf(stage))

    return [
      el('div', { class: 'drawhead' }, views(project, 'Builds'), el('span', { class: 'pair', role: 'group', 'aria-label': 'How far back' }, SPANS.map(([id, name]) => el('button', { class: 'sc-btn xs', 'aria-pressed': String(state.span === id), onclick: () => { state.span = id; draw() } }, name)))),
      el('div', { class: 'tl-counts' }, count(now('building').length, 'being built now'), count(running.length, running.length === 1 ? 'agent or program running' : 'agents and programs running'), count(done.length, 'done'), known.length > 0 && count(lasted(known[Math.floor(known.length / 2)]), 'a usual build')),
      !all.length && !behind.length && el('p', { class: 'empty' }, 'Nothing has been built yet.'),
      part('building', badge('building'), now('building'), 20),
      part('running', el('span', { class: 'sc-badge accent' }, icon('robot'), 'Agents and programs now'), running, 20),
      part('done', badge('done'), done, 10),
      part('testing', badge('testing'), now('testing')),
      part('paused', el('span', { class: 'sc-badge warning' }, icon('player-pause'), 'Set aside'), paused, 4),
      part('ran', el('span', { class: 'sc-badge' }, icon('history'), 'Agents and programs before'), ran, 6)]
  }
  setInterval(() => { if (!document.hidden) for (const n of main.querySelectorAll('.bld-time[data-since]')) n.textContent = timer(Date.now() - n.dataset.since) }, 1000)

  const drawMain = () => {
    const { project, page } = here()
    const crumb = crumbOf(project, page)
    const title = page === 'Board' ? (project === ALL ? 'Every project' : project) : page
    const d = diagramsOf(project).find(one => same(one.page, page))
    if (page !== 'Decisions') delete main.dataset.at
    if (d) {
      const key = `${slug(project)}--${slug(page)}`
      if (isNew(project, d)) { marks[key] = d.versions[0].made; remember() }
      const [one, head] = diagramHead(d)
      const inside = frameFor(one)
      // A frame already on the page stays where it is: moving it would start it again.
      if (inside === frame && inside.isConnected) {
        main.querySelector('.crumb').replaceWith(crumb)
        main.querySelector('.drawhead').replaceWith(head)
        main.querySelector('#answers').replaceWith(answersUnder(one, d))
        tellAsks(frame, askedUnder(one, d))
        main.querySelector('#related').replaceWith(relatedTo(d, project))
        return
      }
      frame = inside
      return put(main, crumb, el('h1', {}, title), head, inside, answersUnder(one, d), relatedTo(d, project))
    }
    frame = undefined
    if (page === 'Bubble' && ball?.stage.isConnected) return ball.update(bubbleOf())
    ball?.destroy()
    ball = undefined
    if (page === 'Decisions') {
      const next = decisionsPage(project).flat(9).filter(Boolean)
      const fresh = el('div', {}, next)
      const [was, will] = [main, fresh].map(n => [...n.querySelectorAll('.question, .decide, iframe.pic')])
      const same = main.dataset.at === location.hash && was.length > 0 && was.length === will.length && was.every((n, i) => (n.dataset.mark ?? n.getAttribute('aria-label')) === (will[i].dataset.mark ?? will[i].getAttribute('aria-label')))
      main.dataset.at = location.hash
      // The same questions as before: only the words and choices change, so the diagrams between them are not loaded again.
      if (same) {
        main.querySelector('.crumb').replaceWith(crumb)
        main.querySelector('.drawhead').replaceWith(fresh.querySelector('.drawhead'))
        was.forEach((n, i) => !n.matches('iframe') && n.replaceWith(will[i]))
        return picsNow().forEach(pic => tellAsks(pic, openOn(pic)))
      }
      return put(main, crumb, el('h1', {}, title), next, credit())
    }
    put(main, crumb, el('h1', {}, title), page === 'Bubble' ? bubble() : page === 'Live values' ? pointsPage() : page === 'Timeline' ? timelinePage(project) : page === 'Builds' ? buildsPage(project) : boardPage(project, page), credit())
    ball?.update(bubbleOf())
  }
  const drawRight = () => {
    const { project } = here()
    const list = inProject(project)
    const yours = list.filter(t => t.you && t.state !== 'done')
    put(right,
      el('div', { class: 'sect' }, el('div', { class: 'label' }, 'On this page'),
        STAGES.map(([s, n]) => { const k = list.filter(t => t.state === s).length; return el('div', { class: 'srow' }, stageBadge(s, n), el('span', { class: 'sc-bar', style: `--c:var(${LOOK[s][2]})` }, el('b', { style: `width:${list.length ? Math.round(k / list.length * 100) : 0}%` })), el('span', {}, String(k))) })),
      el('div', { class: 'sect' }, el('div', { class: 'label' }, youBadge(), ` ${yours.length}`), yours.slice(0, 10).map(t => el('button', { class: 'link', onclick: () => openPeek(t, true) }, t.title, project === ALL && t.group && el('small', {}, t.group)))),
      project !== ALL && [['Diagrams', true], ['Pages', false]].map(([name, kind]) => {
        const mine = diagramsOf(project).filter(d => isDiagram(d) === kind)
        return mine.length > 0 && el('div', { class: 'sect' }, el('div', { class: 'label' }, `${name} (${mine.length})`), mine.slice(0, 8).map(d => el('button', { class: `link${isNew(project, d) ? ' new' : ''}`, onclick: () => go(project, d.page) }, d.page)))
      }))
  }

  const drawMenu = () => {
    document.querySelector('.menu')?.remove()
    fab.setAttribute('aria-expanded', String(state.menu))
    fab.querySelector('.sc-badge')?.remove()
    const { project, page } = here()
    const waiting = youCount(project)
    if (waiting) fab.append(el('span', { class: 'sc-badge', 'aria-hidden': 'true' }, String(waiting)))
    if (!state.menu) return
    const has = name => !state.filter || name.toLowerCase().includes(state.filter.toLowerCase())
    const box = el('input', { id: 'find-page', type: 'search', placeholder: 'Find a page', 'aria-label': 'Find a page', value: state.filter })
    box.oninput = () => {
      state.filter = box.value
      drawMenu()
      const s = document.querySelector('.menu input')
      s.focus()
      s.setSelectionRange(s.value.length, s.value.length)
    }
    const row = (name, kind, extra = '') => el('button', { class: `proj${extra}`, 'aria-current': String(page === name), onclick: () => go(project, name) }, icon(kind), el('span', {}, name))
    const diagrams = diagramsOf(project)
    document.body.append(el('div', { class: 'menu', role: 'dialog', 'aria-label': 'Pages' },
      el('div', { class: 'scroll' },
        el('div', { class: 'only-narrow' }, el('div', { class: 'label' }, 'Projects'), projects().map(projectButton), newProject(), sheets()),
        el('div', { class: 'label' }, project === ALL ? 'Board' : `Board of ${project}`),
        diagrams.length > 6 && el('div', { class: 'finder' }, el('label', { class: 'sc-field' }, icon('search'), box), mic('find-page', 'Find a page')),
        has('Board') && row('Board', 'layout-kanban'),
        has('Timeline') && row('Timeline', 'timeline'),
        has('Builds') && row('Builds', 'hammer'),
        has('Decisions') && row('Decisions', 'help-circle'),
        project === ALL && has('Bubble') && row('Bubble', 'circles'),
        project === ALL && has('Live values') && row('Live values', 'activity'),
        listsOf(project).filter(has).map(name => row(name, 'list-check')),
        project !== ALL && namer('list', 'New ticket page', 'Name of the ticket page', name => { if (!listsOf(project).some(one => same(one, name))) savePlan({ lists: [...(plan.lists ?? []), { project, name }] }); go(project, name) }),
        [['Diagrams', 'chart-dots-3', true], ['Pages', 'file-text', false]].map(([name, mark, kind]) => {
          const mine = diagrams.filter(d => isDiagram(d) === kind && has(d.page))
          return mine.length > 0 && [el('div', { class: 'label apart' }, name), mine.map(d => row(d.page, mark, isNew(project, d) ? ' new' : ''))]
        })),
      el('div', { class: 'foot' }, el('a', { class: 'ext', href: 'https://scaffolding.one', target: '_blank', rel: 'noopener noreferrer' }, 'More themes on scaffolding.one', icon('external-link')))))
  }
  fab.onclick = () => { state.menu = !state.menu; drawMenu() }
  document.addEventListener('click', e => { if (state.menu && !e.target.closest('.menu,#fab')) { state.menu = false; state.naming = ''; drawMenu() } })

  // A ticket as a person would name it in the chat: its number and title, and what is still open on it.
  const chatOf = t => [`Ticket #${t.id} "${t.title}"${t.group ? ` (${t.group})` : ''}, ${nameOf(t.state)}.`, ...(t.decisions ?? []).filter(one => !one.answer).map(one => `To decide: ${one.ask}`), ...(t.points ?? []).filter(p => !p.done).slice(0, 6).map(p => `To do: ${p.text}`)].join('\n')
  const openPeek = (t, toInput = false) => {
    state.peek = t.id
    drawPeek()
    if (toInput) setTimeout(() => document.querySelector('.input textarea')?.focus(), 30)
  }
  const drawPeek = () => {
    const typed = document.querySelector(':is(.peek,.bubin) textarea')
    const draft = typed && Number(typed.dataset.id) === state.peek ? typed.value : undefined
    document.querySelectorAll('.peek,.peekshade').forEach(n => n.remove())
    const t = allTickets().find(x => x.id === state.peek)
    // In the bubble a ticket opens inside its own ball, once the view has flown there.
    if (ball) {
      ball.enter(t && t.state !== 'done' ? t.id : null)
      if (!t || t.state === 'done' || !ball.inside()) return
    }
    if (!t) return
    const close = () => { state.peek = null; drawPeek() }
    const part = (name, ...kids) => el('section', { class: 'part' }, el('div', { class: 'label' }, name), kids)
    const stepsOf = (who, name) => {
      const mine = (t.points ?? []).map((p, i) => [p, i]).filter(([p]) => whoOf(p) === who)
      return mine.length > 0 && part(`${name}, ${mine.filter(([p]) => p.done).length} of ${mine.length} done`,
        mine.map(([p, i]) => el('div', { class: 'steprow' }, el('button', { class: `step${p.done ? ' on' : ''}`, role: 'checkbox', 'aria-checked': String(!!p.done), onclick: () => change(t, { points: t.points.map((each, at) => (at === i ? { ...each, done: !each.done } : each)) }) }, icon(p.done ? 'square-check' : 'square'), el('span', {}, p.text)), openLink(p))))
    }
    const reply = el('textarea', { id: `reply-${t.id}`, 'data-id': t.id, placeholder: 'Write your answer, or what you did' })
    reply.value = draft ?? t.reply ?? ''
    const places = [['Board', 'layout-kanban'], ['Timeline', 'timeline'], t.decisions?.length > 0 && ['Decisions', 'help-circle'], !ball && t.state !== 'done' && ['Bubble', 'circles']].filter(Boolean)
    const near = [diagramsFor(t).slice(0, 12), ticketsNear(t).slice(0, 12)]
    const inner = [
      el('h2', {}, t.title),
      el('div', { class: 'field' }, el('span', {}, 'See it on'), el('span', { class: 'seeon' }, places.map(([name, mark]) => el('button', { class: 'sc-btn xs', onclick: () => show(t, name) }, icon(mark), name)))),
      el('div', { class: 'field' }, el('span', {}, 'Stage'), el('div', { class: 'stagepick', role: 'group', 'aria-label': 'Stage' }, STAGES.map(([s, n]) => el('button', { 'aria-pressed': String(t.state === s), onclick: () => change(t, { state: s }) }, stageBadge(s, n))))),
      el('div', { class: 'field' }, el('span', {}, 'Waiting on you'), el('label', {}, el('input', { type: 'checkbox', checked: !!t.you, onchange: e => change(t, { you: e.target.checked }) }), ' Needs your input')),
      t.due && el('div', { class: 'field' }, el('span', {}, 'Due'), el('span', {}, t.due)),
      t.asked && part('What you asked', el('p', { class: 'say' }, linked(t.asked, t.id))),
      t.advice && part('What Claude recommends', el('p', { class: 'say' }, linked(t.advice, t.id))),
      t.decisions?.length > 0 && part(`Decisions, ${t.decisions.filter(one => one.answer).length} of ${t.decisions.length} made`, t.decisions.map((one, i) => decisionBox(t, one, i))),
      stepsOf('you', 'What you do'),
      t.you && t.state !== 'done' && el('div', { class: 'input' }, el('b', {}, icon('user-exclamation'), needs(t) ? `Waiting on you: ${needs(t)}` : 'Waiting on you'), reply,
        el('span', { class: 'pair' }, mic(`reply-${t.id}`, t.title), el('button', { class: 'sc-btn solid xs', onclick: () => { quiet(); const text = reply.value.trim(); if (!text) return toast('Write something first.'); change(t, { reply: text }).then(yes => yes && toast('Saved. Claude has it.')) } }, 'Send to Claude', icon('arrow-up-right'))),
        t.reply && el('div', { class: 'replied' }, 'Sent. Claude will see it.')),
      stepsOf('claude', 'What Claude does'),
      t.note && part('Where it stands', el('p', { class: 'say' }, linked(t.note, t.id))),
      part('When', historyOf(t).map((one, i, log) => el('div', { class: 'whenrow' }, stageBadge(one.stage, nameOf(one.stage)), el('span', {}, i ? clock(one.at) : `Asked ${clock(one.at)}`), one.stage !== 'done' && el('span', { class: 'end' }, i < log.length - 1 ? lasted(one.to - one.at) : `${lasted(one.to - one.at)} so far`)))),
      near[0].length > 0 && part('Diagrams and pages', near[0].map(d => el('button', { class: 'link', onclick: () => { close(); go(d.project, d.page) } }, icon(isDiagram(d) ? 'chart-dots-3' : 'file-text'), ' ', d.page))),
      near[1].length > 0 && part('Related tickets', near[1].map(one => el('button', { class: 'link', onclick: () => openPeek(one) }, stageBadge(one.state, nameOf(one.state)), ` #${one.id} ${one.title}`)))]
    const tools = [el('button', { class: 'sc-btn xs', onclick: () => talk(chatOf(t)) }, icon('message'), 'Add to chat')]
    const place = el('span', { class: 'crumb' }, el('button', { onclick: () => { close(); go(t.group || ALL) } }, t.group || ALL), t.page && [icon('chevron-right'), t.page])
    if (ball) {
      const was = ball.stage.querySelector('.bubin')
      const box = el('div', { class: 'bubin', role: 'dialog', 'aria-label': t.title }, el('div', { class: 'peekhead' }, el('button', { class: 'sc-btn xs', onclick: close }, icon('arrow-left'), 'Back to the bubble'), place, el('span', { class: 'x' }, tools)), inner)
      ball.stage.append(box)
      if (was) { box.scrollTop = was.scrollTop; was.remove(); box.classList.add('still') }
      return
    }
    document.body.append(el('div', { class: 'peekshade', onclick: close }), el('div', { class: 'peek', role: 'dialog', 'aria-label': t.title },
      el('div', { class: 'peekhead' }, place, el('span', { class: 'x' }, tools, el('button', { class: 'sc-btn xs icon', 'aria-label': 'Close', onclick: close }, icon('x')))),
      inner))
  }
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return
    if (state.peek) { state.peek = null; drawPeek() } else if (state.menu) { state.menu = false; drawMenu() }
  })

  const draw = () => {
    drawLeft()
    drawMain()
    drawRight()
    drawMenu()
    if (state.peek) drawPeek()
  }
  addEventListener('hashchange', () => {
    state.shown = ''
    state.adding = false
    state.naming = ''
    state.sure = ''
    state.stage = ''
    state.made.clear()
    state.typed.clear()
    draw()
    main.scrollTo(0, 0)
    arrive()
    if (state.visit) ball?.visit(state.visit)
    state.visit = ''
  })

  // Nothing is redrawn under somebody's typing: it waits until the box is left.
  let waiting = false
  const refresh = () => {
    if (ear || (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) && document.activeElement.value)) return void (waiting = true)
    waiting = false
    const at = document.activeElement?.id
    draw()
    if (at) document.getElementById(at)?.focus({ preventScroll: true })
  }
  addEventListener('focusout', () => setTimeout(() => { if (waiting) refresh() }))

  const said = text => put(main, el('p', { class: 'empty' }, text))
  const begin = async () => {
    const slow = setTimeout(() => { if (!tickets.size) said('Still opening your planner…') }, 4000)
    db = await window.claude?.use?.('db')
    if (!db) {
      clearTimeout(slow)

      return said('Open this page while signed in to Claude to see your planner.')
    }
    let parts = 0
    let soon = 0
    let drawn = ''
    const heard = () => {
      parts += 1
      clearTimeout(soon)
      if (parts < 3) return
      clearTimeout(slow)
      soon = setTimeout(() => {
        // The first time here nothing is marked as new: only what comes after today's visit is.
        if (!marks.since) { marks.since = Date.now(); remember() }
        // The storage may say the same thing again: the page is drawn anew only when something in it changed.
        const now = JSON.stringify([[...tickets], [...drawings], plan, points, runs])
        if (now === drawn) return
        drawn = now
        refresh()
        feed()
      }, 60)
    }
    const trouble = () => said('The planner could not be read. Close it and open it again.')
    const fill = (map, snap) => {
      map.clear()
      for (const one of snap.docs) map.set(one.id, one.data())
      if (map === tickets) putBack()
      heard()
    }
    db.collection('tickets').onSnapshot(snap => fill(tickets, snap), trouble)
    for (const path of unsaved.keys()) void sendIt(path)
    db.collection('drawings').onSnapshot(snap => fill(drawings, snap), trouble)
    db.doc('planner/plan').onSnapshot(snap => {
      if (snap.exists) plan = { projects: [], lists: [], ...snap.data() }
      heard()
    }, trouble)
    db.doc('planner/points').onSnapshot(snap => {
      points = (snap.exists && snap.data()?.points) || {}
      if (parts >= 3) heard()
    }, () => undefined)
    db.doc('planner/runs').onSnapshot(snap => {
      runs = (snap.exists && snap.data()?.runs) || []
      if (parts >= 3) heard()
    }, () => undefined)
  }
  begin()
  void listen()
}
