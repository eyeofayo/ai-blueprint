// The tickets: one list for a project, read and changed the same way by the pane, the live page and Claude.
// Five stages, the same ones Notion, Jira, Asana and Linear can hold, and apart from them whether the user's input is needed.
export const STATES = [
  ['design', 'Design', 'design', 'palette'],
  ['ready', 'Ready', 'neutral', 'circle'],
  ['building', 'Building', 'accent', 'progress'],
  ['testing', 'Testing', 'testing', 'flask'],
  ['waiting', 'Waiting', 'warning', 'clock'],
  ['done', 'Done', 'success', 'circle-check'],
]
const KINDS = STATES.map(one => one[0])
// The stages tickets had before: a choice to make is designed, a thing to do is ready, and both wait on the user.
const OLD = { decide: 'design', yours: 'ready' }
const stageOf = state => OLD[state] ?? (KINDS.includes(state) ? state : undefined)
const text = (value, most) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, most)
const day = value => (/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? '')) ? String(value) : '')

export const readBoard = raw => {
  try {
    const board = JSON.parse(raw)

    const tickets = Array.isArray(board.tickets) ? board.tickets : []
    for (const one of tickets) {
      if (!OLD[one.state]) continue
      one.you = true
      one.state = OLD[one.state]
    }

    return { next: Number(board.next) || 1, tickets, reviews: board.reviews && typeof board.reviews === 'object' ? board.reviews : {} }
  } catch {
    return { next: 1, tickets: [], reviews: {} }
  }
}

// A ticket is named by its number, or by its title or a part of it when only one ticket has it.
export const findTicket = (board, name) => {
  const asked = String(name ?? '').replace(/^#/, '').trim().toLowerCase()
  const exact = board.tickets.find(one => String(one.id) === asked || one.title.toLowerCase() === asked)
  if (exact || !asked) return exact
  const near = board.tickets.filter(one => one.title.toLowerCase().includes(asked))

  return near.length === 1 ? near[0] : undefined
}

// What the user decides on a ticket: each question with its choices, the one Claude recommends, and the user's answer. An answer
// given stays when the list is written again without it.
const decisionsOf = (list, was = []) => list.map(one => {
  const ask = text(one?.ask, 240)
  const options = [...new Set((Array.isArray(one?.options) ? one.options : []).map(each => text(each, 120)).filter(Boolean))].slice(0, 6)
  const pick = options.find(each => each === text(one?.pick, 120))
  const before = was.find(each => each.ask === ask)
  const answer = text(one?.answer ?? before?.answer, 2000)
  const said = (Array.isArray(one?.said) ? one.said : one?.answer === undefined ? before?.said ?? [] : []).map(each => text(each, 1000)).filter(Boolean).slice(0, 30)

  return { ask, options, ...(pick && { pick }), ...(text(one?.why, 400) && { why: text(one.why, 400) }), ...(answer && { answer }), ...(said.length && { said }) }
}).filter(one => one.ask).slice(0, 12)
/** Where a step is done: a page on the web or on this computer's own server, never anything else. */
const linkOf = value => {
  try {
    const url = new URL(String(value ?? '').trim())
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href.slice(0, 600) : ''
  } catch {
    return ''
  }
}
/** Whose step it is: said by "who", or by how older steps were written. */
export const whoOf = point => point.who ?? (/^claude\b|\((claude|agent)[^)]*\)\s*$/i.test(point.text) ? 'claude' : 'you')

/** One change to the board: `{ add: ticket }`, `{ set: name, ...fields }`, `{ drop: name }`, or `{ review: drawing, verdict, note }`, the person's decision on a drawing. Answers what changed, or undefined. */
export const changeBoard = (board, change, now = Date.now()) => {
  const fields = (from, was) => ({
    ...(from.title !== undefined && text(from.title, 120) && { title: text(from.title, 120) }),
    ...(from.note !== undefined && { note: String(from.note ?? '').trim().slice(0, 2000) }),
    ...(from.asked !== undefined && { asked: String(from.asked ?? '').trim().slice(0, 1500) }),
    ...(from.advice !== undefined && { advice: String(from.advice ?? '').trim().slice(0, 1500) }),
    ...(Array.isArray(from.decisions) && { decisions: decisionsOf(from.decisions, was?.decisions) }),
    ...(from.group !== undefined && { group: text(from.group, 40) }),
    ...(from.page !== undefined && { page: text(from.page, 60) }),
    ...(from.due !== undefined && { due: day(from.due) }),
    ...(Array.isArray(from.points) && { points: from.points.map(one => ({ text: text(one?.text ?? one, 240), done: one?.done === true, ...(['you', 'claude'].includes(one?.who) && { who: one.who }), ...(linkOf(one?.link) && { link: linkOf(one.link) }) })).filter(one => one.text).slice(0, 30) }),
    ...(from.you !== undefined && { you: from.you === true }),
    ...(from.reply !== undefined && { reply: String(from.reply ?? '').trim().slice(0, 4000) }),
    ...(Array.isArray(from.drawings) && { drawings: [...new Set(from.drawings.map(String))].filter(id => /^\d+~/.test(id)).slice(0, 20) }),
  })
  if (change.add) {
    const title = text(change.add.title, 120)
    if (!title) return undefined
    const twin = board.tickets.find(one => one.title.toLowerCase() === title.toLowerCase() && one.state !== 'done')
    if (twin) return changeBoard(board, { ...change.add, set: twin.id }, now)
    const state = stageOf(change.add.state) ?? 'ready'
    const ticket = { id: board.next, note: '', group: '', due: '', ...(OLD[change.add.state] && { you: true }), ...fields(change.add), title, state, at: now, log: [[now, state]] }
    board.next += 1
    board.tickets.push(ticket)

    return ticket
  }
  if (change.review !== undefined) {
    if (!/^\d+~/.test(String(change.review)) || !['yes', 'change', 'later'].includes(change.verdict)) return undefined
    board.reviews[change.review] = { verdict: change.verdict, note: String(change.note ?? '').trim().slice(0, 2000), at: now }

    return board.reviews[change.review]
  }
  const ticket = findTicket(board, change.set ?? change.drop)
  if (!ticket) return undefined
  if (change.drop !== undefined) board.tickets = board.tickets.filter(one => one !== ticket)
  else {
    Object.assign(ticket, fields(change, ticket))
    const stage = stageOf(change.state)
    if (OLD[change.state] && change.you === undefined) ticket.you = true
    if (stage && stage !== ticket.state) {
      ticket.state = stage
      ticket.log.push([now, stage])
    }
  }

  return ticket
}

export const boardText = board =>
  STATES.map(([kind, name]) => {
    const list = board.tickets.filter(one => one.state === kind)

    return list.length ? `${name}:\n${list.map(one => `- #${one.id} ${one.title}${one.group ? ` (${one.group})` : ''}${one.you && one.state !== 'done' ? ' [waiting on you]' : ''}${one.due ? `, due ${one.due}` : ''}${one.note ? `: ${one.note}` : ''}${one.reply ? `\n  The user answered: ${one.reply}` : ''}${(one.decisions || []).map(each => `\n  - Decision: ${each.ask} ${each.answer ? `The user chose: ${[each.answer, ...(each.options?.includes(each.answer) ? each.said ?? [] : [])].join(' / ')}` : '(not answered)'}`).join('')}${(one.points || []).map(point => `\n  - [${point.done ? 'x' : ' '}] ${point.text}`).join('')}`).join('\n')}` : ''
  })
    .filter(Boolean)
    .join('\n\n') || 'No tickets yet.'
