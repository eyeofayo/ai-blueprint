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

/** One change to the board: `{ add: ticket }`, `{ set: name, ...fields }`, `{ drop: name }`, or `{ review: drawing, verdict, note }`, the person's decision on a drawing. Answers what changed, or undefined. */
export const changeBoard = (board, change, now = Date.now()) => {
  const fields = from => ({
    ...(from.title !== undefined && text(from.title, 120) && { title: text(from.title, 120) }),
    ...(from.note !== undefined && { note: String(from.note ?? '').trim().slice(0, 2000) }),
    ...(from.group !== undefined && { group: text(from.group, 40) }),
    ...(from.page !== undefined && { page: text(from.page, 60) }),
    ...(from.due !== undefined && { due: day(from.due) }),
    ...(Array.isArray(from.points) && { points: from.points.map(one => ({ text: text(one?.text ?? one, 240), done: one?.done === true })).filter(one => one.text).slice(0, 30) }),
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
    Object.assign(ticket, fields(change))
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

    return list.length ? `${name}:\n${list.map(one => `- #${one.id} ${one.title}${one.group ? ` (${one.group})` : ''}${one.you && one.state !== 'done' ? ' [waiting on you]' : ''}${one.due ? `, due ${one.due}` : ''}${one.note ? `: ${one.note}` : ''}${one.reply ? `\n  The user answered: ${one.reply}` : ''}${(one.points || []).map(point => `\n  - [${point.done ? 'x' : ' '}] ${point.text}`).join('')}`).join('\n')}` : ''
  })
    .filter(Boolean)
    .join('\n\n') || 'No tickets yet.'
