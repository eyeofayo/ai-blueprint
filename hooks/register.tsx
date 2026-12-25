import { atom, read, update } from 'claude-code'
import type { EngineInterface, McpToolResult, Register } from 'claude-code'

import type { Board, Drawing, Edits, Points, Run, Ticket, Word } from '../types'
import { SOLID, artifactPage, docsOf, drawingDoc, hashOf, isOlder, listedDocs, places, takeBack, writesFor } from './artifact.mjs'
import type { Doc, Listed } from './artifact.d.mts'
import { boardText, changeBoard, readBoard } from './board.mjs'
import { drawingPage, nameOf, readEdits, shownOf, withEdits } from './page.mjs'
import { changePoint, pointsText, readPoints } from './points.mjs'
import { changePlan, contents, placeOf, readPlan } from './plan.mjs'
import { allRuns, cleanRuns, readRuns } from './runs.mjs'

const DRAW = 'mcp__visualize__show_widget'
/** From how many thousand tokens the drawings of a chat are worth taking out of it. */
const HEAVY = 25
const about = atom({ plugin: 'scaffolding-blueprint', key: 'about' } as const, { drawings: 0, tickets: 0, yours: 0, weight: 0 }, { shape: 'about-2' })
const freeing = atom({ plugin: 'scaffolding-blueprint', key: 'freeing' } as const, false, { shape: 'freeing-1' })

// What reads the words and the height of a new drawing. Edge can end at once having done nothing, so each is tried until one works.
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]

const slash = (path: string) => path.replaceAll('\\', '/')
const projectOf = (root: string) => slash(root).split('/').filter(Boolean).at(-1) ?? 'project'
const madeAt = (id: string) => Number(id.split('~')[0])

const folderOf = async ($: EngineInterface) => {
  const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '.'
  const root = await $.session.root()

  return `${slash(home)}/.claude/scaffolding-drawings/${slash(root).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}

const listed = async ($: EngineInterface, folder: string, part: 'items' | 'deleted'): Promise<Drawing[]> =>
  (await $.fs.list(`${folder}/${part}`).catch(() => []))
    .filter(one => /^\d+~.+\.html$/.test(one.name))
    .map(one => shownOf(one.name.slice(0, -5)))
    .sort((a, b) => madeAt(b.id) - madeAt(a.id))

const loadBoard = async ($: EngineInterface, folder: string): Promise<Board> => readBoard(await $.fs.read(`${folder}/board.json`).catch(() => ''))

const refresh = async ($: EngineInterface) => {
  const folder = await folderOf($)
  const [list, gone, board] = await Promise.all([listed($, folder, 'items'), listed($, folder, 'deleted'), loadBoard($, folder)])
  const weighs = await weight($)
  await update($, about, () => ({ drawings: list.length, tickets: board.tickets.length, yours: board.tickets.filter(one => one.you && one.state !== 'done').length, weight: weighs }))

  return { folder, list, gone, board }
}

const onBoard = async ($: EngineInterface, change: Record<string, unknown>) => {
  const folder = await folderOf($)
  const board = await loadBoard($, folder)
  const ticket = changeBoard(board, change)
  if (ticket) await $.fs.write(`${folder}/board.json`, JSON.stringify(board, null, 1))
  await refresh($)
  if (ticket) void sync($)
  void openByItself($).catch(() => undefined)

  return { ticket, board }
}

// A drawing may write its own words when it runs, so they are read from it as a browser draws it.
const readWords = async ($: EngineInterface, folder: string, id: string) => {
  const address = `file:///${`${folder}/items/${id}.html`.replace(/^\//, '').split('/').map((part, at) => (at === 0 ? part : encodeURIComponent(part))).join('/')}`
  for (const browser of BROWSERS) {
    if (!(await $.fs.exists(browser).catch(() => false))) continue
    const asked = await $.process.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${folder}/.browser`, '--virtual-time-budget=5000', '--window-size=712,900', '--dump-dom', address], { timeoutMs: 40000 }).catch(() => undefined)
    const words = asked?.stdout.match(/id="sc-w">([\s\S]*?)<\/script>/)?.[1]
    if (words) return JSON.parse(words) as Word[]
  }

  return []
}
// What goes where in the planner: a file beside the tickets, changed by Claude here and by the person in the planner.
const loadPlan = async ($: EngineInterface, folder: string) => readPlan(await $.fs.read(`${folder}/plan.json`).catch(() => ''))
const onPlan = async ($: EngineInterface, changes: Record<string, unknown>[]) => {
  const folder = await folderOf($)
  const plan = await loadPlan($, folder)
  const done = changes.map(change => changePlan(plan, change))
  if (done.some(Boolean)) {
    await $.fs.write(`${folder}/plan.json`, JSON.stringify({ ...plan, edited: Date.now() }, null, 1))
    void sync($)
  }

  return done
}

const loadPoints = async ($: EngineInterface, folder: string): Promise<Points> => readPoints(await $.fs.read(`${folder}/points.json`).catch(() => ''))
// A value goes to the planner by itself, ahead of the whole round a sync makes.
const onPoints = async ($: EngineInterface, changes: Record<string, unknown>[]) => {
  const folder = await folderOf($)
  const points = await loadPoints($, folder)
  const done = changes.map(change => changePoint(points, change))
  if (!done.some(Boolean)) return done
  await $.fs.write(`${folder}/points.json`, JSON.stringify(points, null, 1))
  sendOne($, 'planner/points', async () => ({ points: await loadPoints($, folder) }))

  return done
}

const sendOne = ($: EngineInterface, path: string, read: () => Promise<Record<string, unknown>>) => {
  syncing = syncing.catch(() => undefined).then(async () => {
    const folder = await folderOf($)
    const synced = await loadSynced($, folder)
    if (!synced) return undefined
    const data = await read()
    const wrote = JSON.parse(await ask($, 'db_write', { slug: synced.slug, ops: [{ op: 'set', path, data }] })) as { results: { version?: number }[] }
    synced.sent[path] = [hashOf(data), wrote.results[0]?.version ?? 0]
    await $.fs.write(`${folder}/artifact.json`, JSON.stringify(synced))

    return synced
  })
  void syncing.catch(() => undefined)
}

// What this chat runs, for the Builds page: its agents, and its programs once they take more than a moment.
const MOMENT = 10_000
let runs: Run[] | undefined
let keeping: Promise<unknown> = Promise.resolve()
let sending = false
let working = 0
let turnFrom = 0
const loadRuns = async ($: EngineInterface, folder: string) => {
  const files = (await $.fs.list(`${folder}/runs`).catch(() => [])).filter(one => one.name.endsWith('.json')).sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, 20)

  return allRuns(await Promise.all(files.map(async one => readRuns(await $.fs.read(`${folder}/runs/${one.name}`).catch(() => '')))))
}
const keepRuns = ($: EngineInterface, change: (now: Run[]) => Run[]) =>
  (keeping = keeping.then(async () => {
    const folder = await folderOf($)
    const file = `${folder}/runs/${(await $.session.id()).replace(/[^A-Za-z0-9-]+/g, '-')}.json`
    runs ??= readRuns(await $.fs.read(file).catch(() => ''))
    const next = cleanRuns(change(runs))
    if (JSON.stringify(next) === JSON.stringify(runs)) return
    runs = next
    await $.fs.write(file, JSON.stringify(runs, null, 1))
    if (sending) return
    sending = true
    void $.clock.sleep(4000).catch(() => undefined).then(() => {
      sending = false
      sendOne($, 'planner/runs', async () => ({ runs: await loadRuns($, folder) }))
    })
  }).catch(() => undefined))
const started = ($: EngineInterface, one: Omit<Run, 'state'>) => keepRuns($, now => [...now.filter(each => each.id !== one.id), { ...one, state: 'running', ...(working && { ticket: working }) }])
const ended = ($: EngineInterface, which: (one: Run) => boolean, state: Run['state'], turn = 0) => keepRuns($, now => now.map(one => (one.state === 'running' && which(one) ? { ...one, state, to: turn > one.from ? turn : Date.now() } : one)))
const timed = async <Ran,>($: EngineInterface, e: { description?: unknown; run_in_background?: unknown }, run: () => Promise<Ran>) => {
  const from = Date.now()
  const id = `program-${from}-${Math.floor(Math.random() * 1e6)}`
  const one = { id, kind: 'program' as const, name: String(e.description ?? ''), from }
  let over = false
  void $.clock.sleep(MOMENT).then(() => over || e.run_in_background === true ? undefined : started($, one)).catch(() => undefined)
  const ran = await run().catch(error => {
    over = true
    void ended($, each => each.id === id, 'failed')
    throw error
  })
  over = true
  const said = ran as { isError?: boolean; deny?: string; result?: { backgroundTaskId?: string } }
  // One that goes on by itself is known by its own name from here.
  const task = said.result?.backgroundTaskId
  if (task) void keepRuns($, now => now.filter(each => each.id !== id)).then(() => started($, { ...one, id: task }))
  else void ended($, each => each.id === id, said.deny !== undefined || said.isError ? 'failed' : 'done')

  return ran
}

const keep = async ($: EngineInterface, title: string, code: string) => {
  const folder = await folderOf($)
  const place = placeOf(title)
  if (place) await onPlan($, [{ place: nameOf(title), ...place }])
  await $.fs.write(`${folder}/items/${Date.now()}~${nameOf(title)}.html`, drawingPage(code, {}, await $.session.id()))
  await refresh($)
  void sync($)
  void openByItself($).catch(() => undefined)
}

const edit = async ($: EngineInterface, id: string, change: (edits: Edits) => void) => {
  const file = `${await folderOf($)}/items/${id}.html`
  const html = await $.fs.read(file)
  const edits = readEdits(html)
  change(edits)
  await $.fs.write(file, withEdits(html, edits))
  void sync($)
}
const newWords = (edits: Edits, word: Word, to: string) => {
  const was = edits.words.find(one => one.p === word.p && one.i === word.i)
  if (was) was.to = to
  else edits.words.push({ p: word.p, i: word.i, from: word.t, to })
}

const move = async ($: EngineInterface, id: string, from: 'items' | 'deleted', as = id) => {
  const folder = await folderOf($)
  await $.fs.rename(`${folder}/${from}/${id}.html`, `${folder}/${as === id && from === 'items' ? 'deleted' : 'items'}/${as}.html`)
  await refresh($)
  void sync($)
}

// The planner itself is a private Claude artifact. Its storage holds a copy of the plan, the tickets and the drawings: the
// mod sends what changed after every change here, and takes back what was ticked or added there.
const SERVER = 'claude-artifacts'
type Synced = { slug: string; url: string; page: string; by?: string; sent: Record<string, [string, number]> }
const textOf = (ran: McpToolResult) => ran.content.map(one => (one as { text?: string }).text ?? '').join('\n')
const ask = async ($: EngineInterface, tool: string, args: Record<string, unknown>) => {
  // A call that never answers would hold up every sync after it.
  const ran = await Promise.race([$.mcp.call(SERVER, tool, args), $.clock.sleep(60_000).then(() => { throw new Error(`${tool} did not answer`) })])
  if (ran.isError) throw new Error(textOf(ran).slice(0, 300))

  return textOf(ran)
}
const field = (text: string, name: string) => text.match(new RegExp(`"${name}":"([^"]*)"`))?.[1] ?? ''
const loadSynced = async ($: EngineInterface, folder: string): Promise<Synced | undefined> => {
  try {
    return JSON.parse(await $.fs.read(`${folder}/artifact.json`)) as Synced
  } catch {
    return undefined
  }
}
const pageNow = async ($: EngineInterface) => {
  const root = slash($.plugin.root)
  const [css = '', js = '', ...solid] = await Promise.all(['artifact.css', 'artifact.js', ...SOLID].map(name => $.fs.read(`${root}/live/window/${name}`)))

  return artifactPage(css, js, solid.join('\n'))
}
// A new page, or a newer one after the mod changed, keeps its storage: only the page is sent again. A chat still running an
// older copy of the mod leaves a newer copy's page alone, or the two would take turns putting their own look on it.
const putPage = async ($: EngineInterface, synced: Synced | undefined): Promise<Synced> => {
  const page = await pageNow($)
  const { version: by } = JSON.parse(await $.fs.read(`${slash($.plugin.root)}/.claude-plugin/plugin.json`)) as { version: string }
  if (synced && isOlder(by, synced.by)) return synced
  if (synced && synced.page === hashOf(page)) return { ...synced, by }
  const base = synced ? field(await ask($, 'get_artifact', { slug: synced.slug }), 'version') : ''
  const made = await ask($, 'publish_version', { title: `Scaffolding Blueprint: ${projectOf(await $.session.root())}`, content: page, ...(synced ? { slug: synced.slug, base_version: base } : { icon: 'plan' }) })
  const slug = field(made, 'slug') || synced?.slug || ''
  await ask($, 'declare_capabilities', { slug, base_version: field(made, 'version'), capabilities: { db: {}, downloads: {}, dictation: {} } })

  return { slug, url: field(made, 'url') || synced?.url || '', page: hashOf(page), by, sent: synced?.sent ?? {} }
}
const pull = async ($: EngineInterface, slug: string, everything: boolean) => {
  const all: Listed[] = []
  for (const collection of everything ? ['tickets', 'planner', 'requests', 'drawings'] : ['tickets', 'planner', 'requests']) {
    let cursor = ''
    do {
      const text = await ask($, 'db_list', { slug, collection, limit: 1000, ...(cursor ? { cursor } : {}) })
      all.push(...listedDocs(text).map(one => ({ ...one, collection })))
      cursor = field(text, 'nextCursor')
    } while (cursor)
  }

  return all
}
const syncNow = async ($: EngineInterface, create: boolean) => {
  const folder = await folderOf($)
  const was = await loadSynced($, folder)
  if (!was && !create) return undefined
  // A page that will not take the newer look still takes the tickets.
  const synced = await putPage($, was).catch(error => {
    if (!was) throw error

    return was
  })
  await $.fs.write(`${folder}/artifact.json`, JSON.stringify(synced))
  const remote = await pull($, synced.slug, !Object.keys(synced.sent).length)
  for (const one of remote) synced.sent[`${one.collection}/${one.id}`] = [hashOf(one.data), one.version]
  // A diagram deleted in Scaffolding Blueprint is put aside, where the drawings tool can bring it back.
  for (const one of remote.filter(each => each.collection === 'requests')) {
    const id = String(one.data['delete'] ?? '')
    if (/^\d+~[\p{L}\p{N}_]+$/u.test(id) && (await $.fs.exists(`${folder}/items/${id}.html`).catch(() => false))) await $.fs.rename(`${folder}/items/${id}.html`, `${folder}/deleted/${id}.html`).catch(() => undefined)
  }
  const [list, board, plan, points, running] = await Promise.all([listed($, folder, 'items'), loadBoard($, folder), loadPlan($, folder), loadPoints($, folder), loadRuns($, folder)])
  if (takeBack(board, plan, remote)) {
    await $.fs.write(`${folder}/board.json`, JSON.stringify(board, null, 1))
    await $.fs.write(`${folder}/plan.json`, JSON.stringify(plan, null, 1))
  }
  const where = places(plan, board, list.map(one => ({ ...one, stamp: madeAt(one.id) })))
  const drawings: Doc[] = []
  for (const one of list) {
    const doc = drawingDoc(await $.fs.read(`${folder}/items/${one.id}.html`).catch(() => ''), one.id, where.get(one.id) ?? { project: 'Everything', page: one.title, stamp: madeAt(one.id) })
    if (doc) drawings.push({ ...doc, stamp: `${madeAt(one.id)}-${hashOf(doc['edits'])}` })
  }
  const gone = remote.filter(one => one.renumbered).map(one => `tickets/${one.id}`)
  for (const batch of writesFor(docsOf(plan, board, drawings, points, running), synced.sent, gone)) {
    try {
      const results = (JSON.parse(await ask($, 'db_write', { slug: synced.slug, ops: batch.map(({ hash, ...op }) => op) })) as { results: { version?: number }[] }).results
      batch.forEach((one, at) => {
        if (one.op === 'delete') delete synced.sent[one.path]
        else synced.sent[one.path] = [one.hash ?? '', results[at]?.version ?? 0]
      })
    } catch {
      // Someone changed it there meanwhile: everything is read again next time.
      synced.sent = {}
      break
    }
  }
  await $.fs.write(`${folder}/artifact.json`, JSON.stringify(synced))
  await refresh($)

  return synced
}
let syncing: Promise<Synced | undefined> = Promise.resolve(undefined)
let lastSync = 0
const sync = ($: EngineInterface, create = false) => {
  lastSync = Date.now()
  syncing = syncing.catch(() => undefined).then(() => syncNow($, create))

  return syncing.catch(() => undefined)
}
// In the app's own side panel. Only the person can move a panel, so the first few openings say how; it stays where they put it.
const inPanel = async ($: EngineInterface) => {
  const ready = await loadSynced($, await folderOf($))
  if (!(ready ?? (await sync($, true)))) return false
  const shown = (await $.tool.call({ tool: 'mcp__ccd_view__show_pane', pane: 'artifact' } as never).catch(() => undefined)) as { deny?: string; isError?: boolean } | undefined
  if (!shown || shown.deny !== undefined || shown.isError) return false
  const told = Number((await $.store.get('window').catch(() => 0)) ?? 0)
  if (told < 3) {
    await $.store.set('window', told + 1).catch(() => undefined)
    $.ui.toast('To have Scaffolding Blueprint left of the chat, right-click its tab, then Move to and the left side. It stays there.', { timeoutMs: 12000 })
  }
  if (ready) void sync($)

  return true
}
const openPlanner = async ($: EngineInterface, page = '') => {
  if (!(await inPanel($))) await openLive($, page)
}
// By itself, once for each session a person looks at, as soon as its project has something to show: at the start, or with
// its first diagram or ticket. Never in a worktree, and never where the app has no side panel.
let byItself = true
let seen = false
let opened = false
const openByItself = async ($: EngineInterface) => {
  if (!byItself || !seen || opened) return
  const { list, board } = await refresh($)
  if (opened || (!list.length && !board.tickets.length) || /\/\.claude\/worktrees\//.test(slash(await $.session.root()))) return
  opened = true
  for (let tries = 0; tries < 5 && !(await inPanel($)); tries += 1) await $.clock.sleep(2000)
}

// One small server for the session, started the first time the window is opened.
let live: Promise<string | undefined> | undefined
const serving = ($: EngineInterface) =>
  (live ??= new Promise(done => {
    void (async () => {
      const root = await $.session.root()
      const child = $.process.spawn({ argv: ['node', `${slash($.plugin.root)}/live/serve.mjs`, await folderOf($), projectOf(root), await $.session.id()] })
      let text = ''
      for await (const piece of child) {
        if (piece.stream !== 'stdout') continue
        text += piece.text
        const lines = text.split('\n')
        text = lines.pop() ?? ''
        for (const line of lines) {
          const said = JSON.parse(line) as { what: string; id?: string; address?: string; text?: string }
          if (said.what === 'ready') done(said.address)
          else if (said.what === 'tell' && said.text) void $.prompt.fill({ text: `${said.text}\n`, mode: 'append' }).catch(() => undefined)
          else void refresh($).catch(() => undefined)
        }
      }
    })()
      .catch(() => undefined)
      .finally(() => {
        live = undefined
        done(undefined)
      })
  }))

// Beside the chat, in the app's own browser panel, wherever this session has one; else in the person's browser.
let panel = ''
const openLive = async ($: EngineInterface, page = '') => {
  await refresh($)
  const served = await serving($)
  if (!served) return void $.ui.toast('The planner needs Node.js 18 or newer on this computer.')
  const url = `${served}#/${page.split('/').map(encodeURIComponent).join('/')}`
  const call = async (tool: string, input: object) => {
    const ran = (await $.tool.call({ tool, ...input } as never).catch(() => undefined)) as { deny?: string; isError?: boolean } | undefined

    return ran && ran.deny === undefined && !ran.isError ? JSON.stringify(ran) : ''
  }
  if (panel && (await call('mcp__Claude_Browser__navigate', { url, tabId: panel })) && (await call('mcp__Claude_Browser__tabs_select', { tabId: panel }))) return
  const opened = await call('mcp__Claude_Browser__preview_start', { url })
  panel = opened.match(/tabId\W+([\w-]+)/)?.[1] ?? ''
  if (panel) await call('mcp__Claude_Browser__tabs_select', { tabId: panel })
  if (opened) return void (await call('mcp__ccd_view__show_pane', { pane: 'preview' }))
  const tries = /^[A-Za-z]:/.test(slash($.plugin.root)) ? [['cmd', '/c', 'start', '', url]] : [['open', url], ['xdg-open', url]]
  for (const one of tries) if (await $.process.run(one).then(ran => ran.exitCode === 0, () => false)) return
  $.ui.toast(`Open this in your browser: ${url}`)
}

// How much of this chat the drawings take: their code is part of what Claude reads with every message.
const weight = async ($: EngineInterface) => {
  const rows = await $.session.messages().catch(() => [])
  if (!Array.isArray(rows)) return 0

  return Math.round(rows.flatMap(row => row.toolUses ?? []).reduce((sum, one) => sum + (one.tool === DRAW ? String(one.input['widget_code'] ?? '').length : 0), 0) / 3.5 / 1000)
}
const LEAVE_OUT = 'Leave out the code of every inline drawing (show_widget): the drawings window keeps them all. Keep only each drawing’s name and what was decided from it.'

const pick = (list: Drawing[], name: unknown) => {
  const asked = String(name ?? '').trim().toLowerCase().replace(/[_\s]+/g, ' ')
  if (!asked || asked === 'latest' || asked === 'last') return list[0]

  return list.find(one => one.id === name || one.title.toLowerCase() === asked) ?? list.find(one => one.title.toLowerCase().includes(asked))
}
const said = (words: Word[], text: unknown) => {
  const asked = String(text ?? '').trim().toLowerCase()

  return words.find(one => one.t.toLowerCase() === asked) ?? (asked ? words.find(one => one.t.toLowerCase().includes(asked)) : undefined)
}

type Asked = { action?: string; drawing?: string; text?: string; to?: string; x?: number; y?: number; title?: string }
const onDrawing = async ($: EngineInterface, asked: Asked): Promise<string> => {
  const { folder, list, gone } = await refresh($)
  if (asked.action === 'list') return list.length ? list.slice(0, 60).map(one => `- ${one.title} (${one.when})`).join('\n') : 'No drawings yet.'
  if (asked.action === 'open') {
    await openPlanner($, String(asked.title ?? ''))

    return 'Opened Scaffolding Blueprint beside the chat.'
  }
  if (asked.action === 'restore') {
    const back = pick(gone, asked.drawing)
    if (!back) return 'No deleted drawing has that name.'
    await move($, back.id, 'deleted')

    return `Put back "${back.title}".`
  }
  const one = pick(list, asked.drawing)
  if (!one) return `No drawing is called "${asked.drawing}". The newest are: ${list.slice(0, 8).map(each => each.title).join('; ')}.`
  if (asked.action === 'save') {
    const file = `${folder.split('/.claude/')[0]}/Downloads/${one.title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'Diagram'}.html`
    await $.fs.write(file, await $.fs.read(`${folder}/items/${one.id}.html`))

    return `Saved "${one.title}" as ${file}.`
  }
  if (asked.action === 'delete') {
    await move($, one.id, 'items')

    return `Deleted "${one.title}" from the window. It can be put back with restore. Its code is still in this chat until the chat is compacted.`
  }
  if (asked.action === 'rename') {
    const as = `${one.id.split('~')[0]}~${nameOf(String(asked.title ?? ''))}`
    if (as !== one.id) await move($, one.id, 'items', as)

    return `Renamed "${one.title}" to "${shownOf(as).title}".`
  }
  const words = await readWords($, folder, one.id)
  if (asked.action === 'words') return `"${one.title}" says:\n${words.map(word => `- ${word.t}`).join('\n')}`
  if (asked.action === 'add_text') {
    await edit($, one.id, edits => edits.notes.push({ x: asked.x ?? 24, y: asked.y ?? 12, t: String(asked.text ?? '') }))

    return `Added to "${one.title}".`
  }
  const word = said(words, asked.text)
  if (!word) return `"${one.title}" does not say "${asked.text}". It says: ${words.map(each => each.t).join('; ')}`
  if (asked.action === 'change_words') await edit($, one.id, edits => newWords(edits, word, String(asked.to ?? '')))
  else if (asked.action === 'move') {
    await edit($, one.id, edits => {
      const was = edits.moves[word.g] ?? [0, 0]
      edits.moves[word.g] = [(was[0] ?? 0) + (asked.x ?? 0), (was[1] ?? 0) + (asked.y ?? 0)]
    })
  } else if (asked.action === 'take_out') await edit($, one.id, edits => edits.gone.push(word.g))
  else return 'Use one of: list, words, change_words, add_text, move, take_out, rename, save, delete, restore, open.'

  return `Done in "${one.title}".`
}

export const register: Register = (on, options) => {
  byItself = options?.['opens'] !== 'Only when I press its button'
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'scaffolding', description: 'Open Scaffolding Blueprint beside the chat: your projects, their tickets and diagrams. Add "browser" to open it in the browser panel, where you can pick parts of it into the chat' })
    await $.tool.register({
      name: 'drawings',
      title: 'Drawings',
      description:
        'Changes the inline drawings kept in Scaffolding Blueprint beside the chat, when the user asks, by voice or text, to change, move, add to, rename, delete or find one. Changing a kept drawing is far cheaper than drawing it again. Actions: list; words (what a drawing says); change_words (text: the words there now, to: the new ones); add_text (text, x and y in pixels from the top left); move (text: words on the piece, x and y: how far in pixels); take_out (text: words on the piece); rename (title); save (a copy in the user’s Downloads folder); delete (first ask whether to save a copy, unless the user has already said); restore; open (the planner; title: a project or Project/Page, such as Shop/Tickets). drawing is its name, part of it, or "latest".',
      searchHint: 'edit delete move rename inline drawing diagram widget text planner',
      inputSchema: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['list', 'words', 'change_words', 'add_text', 'move', 'take_out', 'rename', 'save', 'delete', 'restore', 'open'] },
          drawing: { type: 'string' },
          text: { type: 'string' },
          to: { type: 'string' },
          title: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
        },
        required: ['action'],
      },
    })
    await $.tool.register({
      name: 'tickets',
      title: 'Tickets',
      description:
        'Keeps the project’s ticket board, shown in Scaffolding Blueprint beside the chat under each project. Keep it true as you work, without being asked: add a ticket when work is agreed or held, move it when it starts, waits or is done. Stages: design (being worked out; every decision lives here), ready (agreed, not started: the bubble), building, testing (being validated and tested), waiting (on someone else), done. Set you: true on any ticket that needs the user’s input or action, and false once it no longer does; reply is what the user wrote back from the planner, so read it and act on it. changes is a list, each { add: { title, state, you, asked, advice, decisions, points, note, group, page, due, drawings } }, { set: title or number, and any of the same } or { drop: title or number }; due is YYYY-MM-DD, group the project (it makes that project’s pages in the planner), page a ticket page of that project when it belongs on one, asked what the user asked for, in plain words close to their own; advice what you recommend and why; decisions every choice the user has to make, each { ask, options, pick: the option you recommend, why }, the whole list every time, all of them on the ticket so none is only in the chat, with the user’s answer kept in answer; points the steps it takes, each { text, done, who: you (the user) or claude, link }, the whole list every time, the user’s exact enough to follow; link is the address where the step is done, drawn as an Open button: give one to every step of the user’s that happens on a page, straight to the exact page and tab, not the home page, on the development server that is running (such as http://localhost:3000/settings), else on staging or the live site, and keep the text to what to do and look at there (“Press Export and open the file”, not “Open the app, go to settings…”); check that the address answers before you give it, and never put a key or password in it; note where it stands now. A ticket that waits on the user must say what is wanted by itself: asked, advice, and its decisions or their steps. Titles say what the thing is to someone who has not followed the work; drawings the names of the drawings that belong to it: link the decision card to its ticket, so each can be reviewed and decided in its own view, and its page draws the ticket’s decisions under it with their choices and message boxes. When a decision is about how something looks or fits together, draw it and link the drawing: the Decisions page then shows it beside the choices. With no changes it answers the board. This board is only the picture beside the chat: if the user also keeps tickets in another tool you are connected to (Notion, Jira, Asana, Linear or any other), update those too whenever you change this board, in the same turn.',
      searchHint: 'ticket board bubble backlog plan todo timeline status',
      inputSchema: { type: 'object', properties: { changes: { type: 'array', items: { type: 'object' } } } },
    })
    await $.tool.register({
      name: 'planner',
      title: 'Scaffolding Blueprint',
      description:
        'The planner beside the chat: everything talked about, kept as pages of diagrams instead of text. Every project has a Plan and a Tickets page by itself, and each inline drawing is a page of its own. Title every drawing project__page, such as shop__opening_day: that puts it on its page, and drawing the same title again replaces the page and keeps the earlier version, so keep titles steady. Give each subject its own page as the talk reaches it, without being asked: one page, one thing. The planner files them under two headings. Diagrams are drawn in solid lines or are flows of boxes and arrows; cards, tables, boards and lists are Pages. Whatever explains how something works, moves or fits together is a diagram: draw it as a flow, tree, stack of layers, bar chart or timeline and always give it its data, as the last thing in its code, so its page draws it in solid lines the user can turn and zoom (the chat still shows only the flat one): <script type="application/json" class="sc-solid">DATA</script>, DATA being one of { kind: "flow", items: [{ id, label, note, state }], links: [{ from, to, label }] }, { kind: "tree", root: { label, note, state, children: [...] } }, { kind: "layers", items: [{ label, note, state }] } (first on top), { kind: "bars", items: [{ label, value, note }], unit } or { kind: "timeline", items: [{ label, when, note, state }] }, in strict JSON; labels short, at most 40 items, state one of design, ready, building, testing, waiting, done, and note, state and link labels optional. Anything in it that will change is written as a data point, {{ticket.12.state|building}} or {{name|value now}}, so it stays true without drawing again (see points). With no changes it answers the table of contents: read it to know where the project stands. changes is a list, each { project } (a new project), { list, project } (a ticket page in it), { place: drawing, project, page } (moves a drawing to a page) or { drop: name, project } (removes an empty ticket page).',
      searchHint: 'planner pages projects plan documentation table of contents diagrams of this chat',
      inputSchema: { type: 'object', properties: { changes: { type: 'array', items: { type: 'object' } } } },
    })
    await $.tool.register({
      name: 'points',
      title: 'Live values',
      description:
        'Named values that drawings in Scaffolding Blueprint show, so a drawing never has to be made again because a number, a stage or a word in it changed: set the value and every open drawing that shows it follows at once. Use it whenever something you have drawn changes, and give a new drawing data points for what is likely to change. changes is a list, each { set: name, value, about } or { drop: name }; a name is lowercase with dots or dashes, such as mollama.staging; value is a number, a word or a short line; about says what it is in a few plain words. In a drawing’s sc-solid data write {{name|value now}} in any label, note, when, state or value (state must come out as design, ready, building, testing, waiting or done; value as a number). In the drawing’s HTML write <span data-point="name">value now</span>. Tickets are data points already, with nothing to set: ticket.12.state, ticket.12.title, ticket.12.steps, and count.all.building or count.<project in lowercase with dashes>.<stage>, .open or .you (waiting on the user). Prefer those for anything a ticket tracks. Only true values: never set one you have not checked. With no changes it answers the list.',
      searchHint: 'live value data point update diagram number stage status without redrawing',
      inputSchema: { type: 'object', properties: { changes: { type: 'array', items: { type: 'object' } } } },
    })
    void refresh($).catch(() => undefined)
    // Nothing of an earlier sitting of this chat is still running.
    if (!runs) void ended($, () => true, 'stopped')

    return next(e)
  })
  on('session.attach', async ($, e, next) => {
    if (e.surface === 'desktop') seen = true
    void openByItself($).catch(() => undefined)

    return next(e)
  }).catch(($, e, next) => next(e))

  // "/scaffolding browser" opens it in the browser panel, where the app's own picker can select any part of it.
  on('command.run', { command: 'scaffolding' }, async ($, e) => {
    const { list, board } = await refresh($)
    await (e.args.trim().toLowerCase() === 'browser' ? openLive($) : openPlanner($))

    return { text: `${list.length} diagrams and ${board.tickets.length} tickets in Scaffolding Blueprint.` }
  })
  // The answer stands in for the tool; every other call goes on untouched.
  on('tool.call', async ($, e, next) => {
    const tool = e.tool as string
    const asked = e as unknown as Asked & { changes?: Record<string, unknown>[]; title?: unknown; widget_code?: unknown }
    if (tool === 'mcp__scaffolding-blueprint__drawings') return { result: await onDrawing($, asked).catch(no => `That did not work: ${String(no)}`) } as never
    if (tool === 'mcp__scaffolding-blueprint__planner') {
      const { folder, list, board } = await refresh($)
      const changes = (Array.isArray(asked.changes) ? asked.changes.slice(0, 300) : []).map(one => (one['place'] === undefined ? one : { ...one, place: pick(list, one['place'])?.id ?? '' }))
      if (changes.length) return { result: (await onPlan($, changes)).map((done, at) => `${done ? 'Done' : 'Not understood'}: ${JSON.stringify(changes[at])}`).join('\n') } as never
      const book = contents(await loadPlan($, folder), board, list.map(one => ({ ...one, stamp: madeAt(one.id) })))

      return { result: book.map(project => `${project.name}: ${project.pages.map(page => page.name).join('; ')}`).join('\n') } as never
    }
    if (tool === 'mcp__scaffolding-blueprint__points') {
      const changes = Array.isArray(asked.changes) ? asked.changes.slice(0, 100) : []
      if (!changes.length) return { result: pointsText(await loadPoints($, await folderOf($))) } as never

      return { result: (await onPoints($, changes)).map((done, at) => done ?? `Not understood: ${JSON.stringify(changes[at])}. A name is lowercase with dots or dashes, and names starting ticket. or count. come from the tickets.`).join('\n') } as never
    }
    if (tool === 'mcp__scaffolding-blueprint__tickets') {
      const lines: string[] = []
      const { list } = await refresh($)
      const withIds = (from: Record<string, unknown>) => (Array.isArray(from['drawings']) ? { ...from, drawings: from['drawings'].map(name => pick(list, name)?.id).filter(Boolean) } : from)
      for (const raw of Array.isArray(asked.changes) ? asked.changes.slice(0, 100) : []) {
        const change = withIds(raw['add'] && typeof raw['add'] === 'object' ? { ...raw, add: withIds(raw['add'] as Record<string, unknown>) } : raw)
        const { ticket } = await onBoard($, change)
        if (ticket && ['building', 'testing'].includes(String((change['add'] as { state?: string } | undefined)?.state ?? change['state'] ?? ''))) working = ticket.id
        else if (ticket?.id === working && !['building', 'testing'].includes(ticket.state)) working = 0
        const name = change['set'] ?? change['drop'] ?? 'a ticket with no title'
        lines.push(ticket ? `#${ticket.id} ${ticket.title}: ${change['drop'] === undefined ? ticket.state : 'deleted'}` : `No ticket is "${String(name)}".`)
      }

      return { result: lines.length ? lines.join('\n') : boardText((await refresh($)).board) } as never
    }
    if ((tool === 'Bash' || tool === 'PowerShell') && !(e as { agentId?: string }).agentId) return timed($, e as never, () => next(e))
    const ran = await next(e)
    if (tool !== DRAW || 'deny' in ran) return ran
    if (typeof asked.widget_code === 'string') void keep($, typeof asked.title === 'string' ? asked.title : 'drawing', asked.widget_code).catch(() => undefined)

    return ran
  }).catch(($, e, next) => next(e))

  // Ticks made in the planner come back at the end of each turn.
  on('turn.complete', async ($, e, next) => {
    const agent = e.agentId
    if (agent) void ended($, one => one.id === agent, e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'stopped' : 'failed')
    if (Date.now() - lastSync > 15000) void sync($)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('agent.spawn', async ($, e, next) => {
    const ran = await next(e)
    if (ran.agentId) void started($, { id: ran.agentId, kind: 'agent', name: e.description ?? '', from: Date.now(), model: ran.model })

    return ran
  }).catch(($, e, next) => next(e))
  // A program in the background wakes the chat when it ends, so it ended as that turn began.
  on('turn.start', async ($, e, next) => {
    if (!(e as { agentId?: string }).agentId) turnFrom = Date.now()

    return next(e)
  }).catch(($, e, next) => next(e))
  on('classic.Stop', async ($, e, next) => {
    const going = (e as { background_tasks?: { id: string }[] }).background_tasks
    if (going) void ended($, one => one.kind === 'program' && !going.some(task => task.id === one.id), 'done', turnFrom)

    return next(e)
  }).catch(($, e, next) => next(e))
  on('session.end', async ($, e, next) => {
    await ended($, () => true, 'stopped')

    return next(e)
  }).catch(($, e, next) => next(e))

  on('session.compact', async ($, e, next) => next({ ...e, instructions: [e.instructions, LEAVE_OUT].filter(Boolean).join('\n') })).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const now = await read($, about)
    if (!now.drawings && !now.tickets) return next(e)
    const { Box, Text, Button } = $.ui.resolve(e)
    const sure = await read($, freeing)

    return (
      <Box gap={1}>
        <Button key="planner" onPress={() => openPlanner($)}>{now.yours ? `Scaffolding Blueprint (${now.yours} waiting on you)` : 'Scaffolding Blueprint'}</Button>
        {now.weight >= HEAVY && !sure && <Button key="free" onPress={() => update($, freeing, () => true)}>{`Free ${now.weight}k`}</Button>}
        {sure && <Text dimColor>The chat becomes a summary; the drawings stay.</Text>}
        {sure && (
          <Button key="free-yes" onPress={async () => {
            await update($, freeing, () => false)
            await $.session.compact({ instructions: LEAVE_OUT }).catch(() => $.ui.toast('Wait until Claude has finished, then press it again.'))
            await refresh($)
          }}>Summarise</Button>
        )}
        {sure && <Button key="free-no" onPress={() => update($, freeing, () => false)}>Cancel</Button>}
      </Box>
    )
  })
}
