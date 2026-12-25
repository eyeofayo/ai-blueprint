// What the AI models of each chat run: the agents it starts and the programs that take more than a moment. One file a chat, in
// runs/, so chats side by side never write over each other. A command itself is never kept, only what it was said to do.
const KINDS = ['agent', 'program']
const STATES = ['running', 'done', 'failed', 'stopped']
const MOST = 60
const SHOWN = 150
// A chat that was closed at once cannot say how its runs ended.
const LOST = 12 * 60 * 60 * 1000
const line = (value, most) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, most)

export const cleanRuns = list => (Array.isArray(list) ? list : []).filter(one => one && KINDS.includes(one.kind) && STATES.includes(one.state) && one.id && Number(one.from) > 0).map(one => ({
  id: line(one.id, 80), kind: one.kind, name: line(one.name, 160) || (one.kind === 'agent' ? 'An agent' : 'A program'), state: one.state, from: Number(one.from),
  ...(Number(one.to) > 0 && { to: Number(one.to) }), ...(one.model && { model: line(one.model, 60) }), ...(Number(one.ticket) > 0 && { ticket: Number(one.ticket) }),
})).slice(-MOST)

export const readRuns = raw => {
  try {
    return cleanRuns(JSON.parse(raw))
  } catch {
    return []
  }
}

/** The runs of every chat, newest first. */
export const allRuns = (files, now = Date.now()) => files.flat().map(one => (one.state === 'running' && now - one.from > LOST ? { ...one, state: 'stopped' } : one)).sort((a, b) => b.from - a.from).slice(0, SHOWN)
