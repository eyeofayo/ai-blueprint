// The planner as a Claude artifact: its one page, and what is kept in its storage. A document for each ticket, one for each
// drawing (its code and the changes made to it), and one for the projects and ticket pages.
import { drawingPage, readEdits } from './page.mjs'
import { contents } from './plan.mjs'
import { fontLinks, themeCss } from './themes.mjs'

const inScript = value => JSON.stringify(value).replace(/</g, '\\u003c')

/** What draws a diagram in solid lines, in the order it must load: these files of live/window. */
export const SOLID = ['solid/engine.js', 'solid/solid.js', 'solid-diagrams.js', 'solid-frame.js']

/** The whole page: the planner's styles and script, and the empty page a drawing is put into. */
export const artifactPage = (css, js, solid = '') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Scaffolding Blueprint</title>
<meta name="claude:search" content="Scaffolding Blueprint, a planner kept from a chat: projects down the left, a board of six stages with cards dragged between them, what is on the page down the right, and every diagram as a page of its own in a floating menu. A card opens beside the board with its steps and a box for the user's answer. Also called a kanban board, project board or roadmap.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css">
${fontLinks}
<style>
${themeCss()}${css}</style>
</head>
<body>
<div class="app">
<nav class="rail" id="left" aria-label="Projects"></nav>
<main class="main" id="page"></main>
<aside class="rail right" id="right" aria-label="On this page"></aside>
</div>
<button class="sc-btn fab" id="fab" aria-label="Pages" aria-expanded="false"><i class="ti ti-layout-sidebar-left-expand" aria-hidden="true"></i></button>
<script type="application/json" id="shell">${inScript({ page: drawingPage('%%CODE%%', '%%EDITS%%'), solid })}</script>
<script>
${js}</script>
</body>
</html>
`

const OPEN = '<div id="sc-d">'
const CLOSE = '</div>\n<div id="sc-n">'
/** One kept drawing as it is stored: where it belongs, its code and the changes made to it. */
export const drawingDoc = (html, id, place) => {
  const from = html.indexOf(OPEN)
  const to = html.lastIndexOf(CLOSE)

  return from < 0 || to < from ? undefined : { id, project: place.project, page: place.page, made: Number(id.split('~')[0]), stamp: place.stamp, code: html.slice(from + OPEN.length, to), edits: readEdits(html) }
}
/** Where every kept drawing belongs, by its id. */
export const places = (plan, board, items) => new Map(contents(plan, board, items).flatMap(project => project.pages.filter(page => page.kind === 'drawing').flatMap(page => page.versions.map(one => [one.id, { project: project.name, page: page.name, stamp: one.stamp }]))))

/** A document's name may hold no tilde or odd letter. */
export const docId = id => id.replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 120)

/** A short fingerprint of a document, to send only what changed, whatever order its fields came back in. */
export const hashOf = value => {
  const text = JSON.stringify(value, (key, one) => (one && typeof one === 'object' && !Array.isArray(one) ? Object.fromEntries(Object.entries(one).sort(([a], [b]) => (a < b ? -1 : 1))) : one))
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619)

  return (h >>> 0).toString(36)
}
/** Whether version `mine` came before `theirs`; one that is not known is never older. */
export const isOlder = (mine, theirs) => {
  if (!mine || !theirs) return false
  const [a, b] = [mine, theirs].map(one => String(one).split('.').map(Number))
  const at = [0, 1, 2].find(i => (a[i] || 0) !== (b[i] || 0))

  return at !== undefined && (a[at] || 0) < (b[at] || 0)
}
const lastChange = ticket => Number(ticket.edited) || Number(ticket.log?.at(-1)?.[0]) || Number(ticket.at) || 0

/** Every document the planner should hold, by its path: the plan, the data points, each ticket, each kept drawing. */
export const docsOf = (plan, board, drawings, points = {}, runs = []) => {
  const docs = new Map([['planner/plan', { projects: plan.projects ?? [], lists: plan.lists ?? [], edited: Number(plan.edited) || 0 }], ['planner/points', { points }], ['planner/runs', { runs }]])
  for (const one of board.tickets) docs.set(`tickets/${one.id}`, { ...one, edited: lastChange(one) })
  for (const one of drawings) docs.set(`drawings/${docId(one.id)}`, one)

  return docs
}

/** The documents a db_list answer holds, one JSON object a line. */
export const listedDocs = text => String(text).split('\n').filter(line => line.startsWith('{"data"') || line.startsWith('{"id"')).map(line => { try { return JSON.parse(line) } catch { return undefined } }).filter(Boolean)

/** What the planner changed since it was last read: tickets ticked or added there, and its projects and ticket pages. Changes the board and plan in place and answers whether anything changed. */
export const takeBack = (board, plan, remote, now = Date.now()) => {
  let changed = false
  for (const doc of remote.filter(one => one.collection === 'tickets')) {
    const theirs = doc.data
    const mine = board.tickets.find(one => String(one.id) === doc.id)
    if (mine) {
      if (lastChange(theirs) <= lastChange(mine)) continue
      for (const field of ['title', 'state', 'you', 'reply', 'note', 'points', 'asked', 'advice', 'decisions', 'log', 'page', 'group', 'due']) if (theirs[field] !== undefined) mine[field] = theirs[field]
      mine.edited = lastChange(theirs)
      changed = true
    } else if (Number(doc.id) >= 100000 && theirs?.title) {
      board.tickets.push({ ...theirs, id: board.next, edited: now })
      board.next += 1
      doc.renumbered = true
      changed = true
    }
  }
  const theirPlan = remote.find(one => one.collection === 'planner' && one.id === 'plan')?.data
  if (theirPlan && (Number(theirPlan.edited) || 0) > (Number(plan.edited) || 0)) {
    plan.projects = theirPlan.projects ?? []
    plan.lists = theirPlan.lists ?? []
    plan.edited = Number(theirPlan.edited)
    changed = true
  }

  return changed
}

/** The writes that bring the planner up to date, in batches of at most 50 and about 600 KB. */
export const writesFor = (docs, sent, gone = []) => {
  const ops = []
  for (const [path, doc] of docs) {
    const hash = hashOf(doc)
    if (sent[path]?.[0] === hash) continue
    ops.push({ op: 'set', path, data: doc, hash, ...(sent[path]?.[1] ? { ifVersion: sent[path][1] } : {}) })
  }
  for (const path of [...Object.keys(sent).filter(path => !docs.has(path)), ...gone]) ops.push({ op: 'delete', path, ...(sent[path]?.[1] ? { ifVersion: sent[path][1] } : {}) })
  const batches = []
  let size = Infinity
  for (const one of ops) {
    const weight = JSON.stringify(one.data ?? '').length
    if (size + weight > 600000 || batches.at(-1)?.length >= 50) batches.push([]), (size = 0)
    if (!batches.length) batches.push([])
    batches.at(-1).push(one)
    size += weight
  }

  return batches
}
