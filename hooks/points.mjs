// Data points: named values the drawings and pages read. Claude changes one value and everything that shows it follows; the
// drawing itself is never made again. One file for a folder, points.json, beside the tickets.
const NAME = /^[a-z0-9][a-z0-9._-]{0,79}$/
const MOST = 500
const KEPT = 50
// What the tickets answer by themselves, so nobody may set it by hand.
const OWN = /^(ticket|count)\./
const valueOf = value => (typeof value === 'number' ? (Number.isFinite(value) ? value : undefined) : typeof value === 'boolean' ? value : typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 240) : undefined)
export const pointName = name => {
  const asked = String(name ?? '').trim().toLowerCase().replace(/[\s_/]+/g, '-')

  return NAME.test(asked) && !OWN.test(asked) ? asked : ''
}

export const readPoints = raw => {
  try {
    const all = JSON.parse(raw)

    return Object.fromEntries(Object.entries(all && typeof all === 'object' && !Array.isArray(all) ? all : {}).filter(([name, one]) => pointName(name) === name && valueOf(one?.value) !== undefined))
  } catch {
    return {}
  }
}

/** One change: `{ set: name, value, about }` or `{ drop: name }`. Answers what it did in words, or undefined when it was not understood. */
export const changePoint = (points, change, now = Date.now()) => {
  const name = pointName(change?.set ?? change?.drop)
  if (!name) return undefined
  if (change.drop !== undefined) {
    if (!points[name]) return undefined
    delete points[name]

    return `${name}: taken out`
  }
  const was = points[name]
  const value = valueOf(change.value ?? was?.value)
  if (value === undefined || (!was && Object.keys(points).length >= MOST)) return undefined
  const about = change.about === undefined ? was?.about : String(change.about ?? '').trim().slice(0, 160)
  const same = was && was.value === value
  points[name] = { value, at: same ? was.at : now, ...(about && { about }), log: same ? was.log ?? [] : [...(was?.log ?? []), [now, value]].slice(-KEPT) }

  return `${name}: ${same ? 'already ' : was ? `${was.value} to ` : ''}${value}`
}

export const pointsText = points => Object.entries(points).map(([name, one]) => `- ${name}: ${one.value}${one.about ? ` (${one.about})` : ''}`).join('\n') || 'No data points yet.'
