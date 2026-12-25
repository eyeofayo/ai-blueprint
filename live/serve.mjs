// The planner's own small server, so a change made there is kept. It answers this computer only (127.0.0.1), under an
// address with a secret in it that is new each time, and touches nothing outside the folder it is given. It prints one
// line when it is ready and one for each drawing that changes, which the mod reads.
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { changeBoard, readBoard } from '../hooks/board.mjs'
import { ALL, changePlan, contents, readPlan } from '../hooks/plan.mjs'
import { readPoints } from '../hooks/points.mjs'
import { allRuns, readRuns } from '../hooks/runs.mjs'
import { freshened, nameOf, shownOf, withEdits } from '../hooks/page.mjs'
import { SOLID, artifactPage, docId, drawingDoc, hashOf, places } from '../hooks/artifact.mjs'

const [folder, project = 'project', chat = ''] = process.argv.slice(2)
const secret = randomBytes(18).toString('hex')
const GOOD = /^\d+~[\p{L}\p{N}_]+$/u
const file = (part, id) => join(folder, part, `${id}.html`)
const idsIn = part => (existsSync(join(folder, part)) ? readdirSync(join(folder, part)) : []).filter(one => one.endsWith('.html')).map(one => one.slice(0, -5)).filter(id => GOOD.test(id)).sort((a, b) => parseInt(b) - parseInt(a))
const say = (what, id) => console.log(JSON.stringify({ what, id }))
const carry = (id, from, to, as = id) => {
  mkdirSync(join(folder, to), { recursive: true })
  renameSync(file(from, id), file(to, as))
}
// The page itself: plain files, in the Blueprint theme.
const here = import.meta.dirname ?? fileURLToPath(new URL('.', import.meta.url))
// Where Claude's Artifacts panel is not, Scaffolding Blueprint is the same page, served here. Its storage is a stand-in that reads
// these files and writes back to them. What was read while something was being saved is thrown away, being older than it.
const LOCAL = `<script>{let sig='';let wrote=0;let data;const subs={tickets:[],drawings:[],plan:[],points:[],runs:[]};
const fire=()=>{if(!data)return;subs.tickets.forEach(f=>f({docs:data.tickets.map(t=>({id:String(t.id),data:()=>t}))}));subs.drawings.forEach(f=>f({docs:data.drawings.map(d=>({id:d.key,data:()=>d}))}));subs.plan.forEach(f=>f({exists:true,data:()=>data.plan}));subs.points.forEach(f=>f({exists:true,data:()=>({points:data.points})}));subs.runs.forEach(f=>f({exists:true,data:()=>({runs:data.runs})}))};
const poll=async()=>{const at=wrote;try{const j=await(await fetch('docs?since='+sig)).json();if(!j.same&&at===wrote){sig=j.sig;data=j;fire()}}catch{}setTimeout(poll,1500)};poll();
const send=(path,how,fields)=>(wrote++,fetch('doc',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({path,how,fields})})).then(r=>{wrote++;if(!r.ok)throw new Error('refused');sig=''});
window.claude={chat:text=>send('requests/chat','set',{tell:text}),use:async n=>n!=='db'?null:({collection:c=>({onSnapshot:cb=>{(subs[c]??[]).push(cb);fire()}}),doc:p=>({onSnapshot:cb=>{subs[{'planner/points':'points','planner/runs':'runs'}[p]??'plan'].push(cb);fire()},update:f=>send(p,'update',f),set:f=>send(p,'set',f)})})}}</script>`
const part = name => readFileSync(join(here, 'window', name), 'utf8')
const page = () => artifactPage(part('artifact.css'), part('artifact.js'), SOLID.map(part).join('\n')).replace('<script type="application/json"', () => `${LOCAL}<script type="application/json"`)
const stampOf = path => (existsSync(path) ? statSync(path).mtimeMs : 0)
const runsIn = () => (existsSync(join(folder, 'runs')) ? readdirSync(join(folder, 'runs')) : []).filter(one => one.endsWith('.json')).map(one => join(folder, 'runs', one)).sort((a, b) => stampOf(b) - stampOf(a)).slice(0, 20)
const docs = since => {
  const ids = idsIn('items')
  const sig = hashOf([ids, ids.map(id => stampOf(file('items', id))), stampOf(boardFile), stampOf(planFile), stampOf(pointsFile), runsIn().map(stampOf)])
  if (since === sig) return { sig, same: true }
  const now = board()
  const kept = plan()
  const where = places(kept, now, ids.map(id => ({ ...shownOf(id), stamp: parseInt(id) })))
  const drawings = ids.map(id => {
    const doc = drawingDoc(readFileSync(file('items', id), 'utf8'), id, where.get(id) ?? { project: ALL, page: shownOf(id).title, stamp: parseInt(id) })
    return doc && { ...doc, key: docId(id), stamp: `${parseInt(id)}-${stampOf(file('items', id))}` }
  }).filter(Boolean)

  return { sig, tickets: now.tickets, plan: { projects: kept.projects, lists: kept.lists, edited: kept.edited ?? 0 }, points: readPoints(existsSync(pointsFile) ? readFileSync(pointsFile, 'utf8') : ''), runs: allRuns(runsIn().map(one => readRuns(readFileSync(one, 'utf8')))), drawings }
}
// What the page writes, done to the files: a ticket changed or added, the projects and ticket pages, a diagram put aside.
const take = ({ path, fields }) => {
  const [kind, name] = String(path).split('/')
  if (kind === 'tickets' && fields && typeof fields === 'object') {
    const now = board()
    const there = now.tickets.some(one => String(one.id) === name)
    const ticket = changeBoard(now, there ? { ...fields, set: Number(name) } : { add: fields })
    if (ticket) writeFileSync(boardFile, JSON.stringify(now, null, 1))
    say('board', '')

    return !!ticket
  }
  if (kind === 'planner' && name === 'plan') {
    const now = plan()
    writeFileSync(planFile, JSON.stringify({ ...now, projects: Array.isArray(fields?.projects) ? fields.projects.map(String).slice(0, 100) : now.projects, lists: Array.isArray(fields?.lists) ? fields.lists.slice(0, 300) : now.lists, edited: Date.now() }, null, 1))

    return true
  }
  if (kind === 'requests' && typeof fields?.tell === 'string' && fields.tell.trim()) {
    console.log(JSON.stringify({ what: 'tell', text: fields.tell.trim().slice(0, 2000) }))

    return true
  }
  if (kind === 'requests' && GOOD.test(String(fields?.delete ?? '')) && existsSync(file('items', fields.delete))) {
    carry(fields.delete, 'items', 'deleted')
    say('delete', fields.delete)

    return true
  }

  return false
}
const boardFile = join(folder, 'board.json')
const planFile = join(folder, 'plan.json')
const pointsFile = join(folder, 'points.json')
const plan = () => readPlan(existsSync(planFile) ? readFileSync(planFile, 'utf8') : '')
const board = () => readBoard(existsSync(boardFile) ? readFileSync(boardFile, 'utf8') : '')
// Which chat a drawing was made in is written at its top, and never changes.
const chats = new Map()
const chatOf = id => {
  const time = id.split('~')[0]
  if (!chats.has(time)) chats.set(time, readFileSync(file('items', id), 'utf8').slice(0, 300).match(/<meta name="chat" content="([^"]*)">/)?.[1] ?? '')

  return chats.get(time)
}
const state = () => {
  const now = board()
  const items = idsIn('items').map(id => ({ ...shownOf(id), here: !!chat && chatOf(id) === chat, stamp: statSync(file('items', id)).mtimeMs }))

  return { all: ALL, board: now, book: contents(plan(), now, items) }
}
const body = async request => {
  let text = ''
  for await (const piece of request) if ((text += piece).length > 400000) throw new Error('too long')

  return JSON.parse(text || '{}')
}

const server = createServer(async (request, response) => {
  const answer = (status, text, type = 'application/json') => {
    response.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' })
    response.end(text)
  }
  try {
    const home = `127.0.0.1:${server.address().port}`
    const [, key, what = '', rest = ''] = decodeURIComponent(new URL(request.url, `http://${home}`).pathname).split('/')
    const id = rest.replace(/\.html$/, '')
    if (request.headers.host !== home || key !== secret) return answer(404, '{}')
    if (request.method === 'GET') {
      if (what === 'item') return GOOD.test(id) && existsSync(file('items', id)) ? answer(200, freshened(readFileSync(file('items', id), 'utf8')), 'text/plain') : answer(404, '', 'text/plain')
      if (what === 'state') return answer(200, JSON.stringify(state()))

      if (what === 'docs') return answer(200, JSON.stringify(docs(new URL(request.url, `http://${home}`).searchParams.get('since') ?? '')))
      if (what === '') return answer(200, page(), 'text/html')

      return answer(404, '{}')
    }
    if (request.method !== 'POST' || request.headers.origin !== `http://${home}`) return answer(404, '{}')
    const sent = await body(request)
    if (what === 'doc') return answer(take(sent) ? 200 : 400, '{}')
    if (what === 'board') {
      const now = board()
      const ticket = changeBoard(now, sent)
      if (ticket) writeFileSync(boardFile, JSON.stringify(now, null, 1))
      if (typeof sent.tell === 'string' && sent.tell.trim()) console.log(JSON.stringify({ what: 'tell', text: sent.tell.trim().slice(0, 2000) }))
      say('board', '')

      return answer(ticket || sent.tell ? 200 : 400, JSON.stringify({ ticket, board: now }))
    }
    if (what === 'plan') {
      const now = plan()
      const done = changePlan(now, sent)
      if (done) writeFileSync(planFile, JSON.stringify(now, null, 1))

      return answer(done ? 200 : 400, '{}')
    }
    if (!GOOD.test(id)) return answer(404, '{}')
    if (what === 'save' && existsSync(file('items', id))) writeFileSync(file('items', id), withEdits(readFileSync(file('items', id), 'utf8'), sent))
    else if (what === 'delete' && existsSync(file('items', id))) carry(id, 'items', 'deleted')
    else if (what === 'restore' && existsSync(file('deleted', id))) carry(id, 'deleted', 'items')
    else if (what === 'erase' && existsSync(file('deleted', id))) rmSync(file('deleted', id), { force: true })
    else if (what === 'rename' && existsSync(file('items', id))) {
      const as = `${id.split('~')[0]}~${nameOf(String(sent.title ?? ''))}`
      if (as !== id && !existsSync(file('items', as))) carry(id, 'items', 'items', as)
      say('rename', as)

      return answer(200, JSON.stringify({ id: as }))
    } else return answer(404, '{}')
    say(what, id)
    answer(200, '{"id":' + JSON.stringify(id) + '}')
  } catch {
    answer(400, '{}')
  }
})
// The same port for a project every time, so its window keeps the theme chosen in it; another one when that is taken.
const port = 41000 + [...folder].reduce((sum, mark) => (sum * 31 + mark.charCodeAt(0)) % 8000, 7)
const ready = () => console.log(JSON.stringify({ what: 'ready', address: `http://127.0.0.1:${server.address().port}/${secret}/` }))
server.once('error', () => server.listen(0, '127.0.0.1', ready))
server.listen(port, '127.0.0.1', ready)
