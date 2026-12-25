import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import { hashOf, isOlder } from '../hooks/artifact.mjs'
import { allRuns } from '../hooks/runs.mjs'

const DRAW = 'mcp__visualize__show_widget'
// What stands beneath the mod: a home, a project, and a folder of files kept in memory.
const beneath = (on: On, files = new Map<string, string>()) => {
  const slash = (path: string) => path.replaceAll('\\', '/')
  on('env.get', () => ({ value: 'C:/Users/me' }))
  on('session.root', () => ({ value: 'D:/work' }))
  on('session.id', () => ({ value: 'chat-1' }))
  on('session.messages', () => ({ value: [] }) as never)
  on('command.register', () => ({ value: { command: 'x' } }))
  on('tool.register', () => ({ value: { tool: 'x' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.list', (_, e) => ({ value: [...files.keys()].filter(path => path.startsWith(`${slash(e.path ?? '')}/`)).map(path => ({ name: path.slice(slash(e.path ?? '').length + 1), kind: 'file' as const, size: 1, mtimeMs: 1, isLink: false })) }))
  on('fs.read', (_, e) => ({ value: files.get(slash(e.path)) ?? files.get(slash(e.path).split('/').pop() ?? '') ?? '' }) as never)
  on('fs.write', (_, e) => {
    files.set(slash(e.path), e.text)

    return { value: undefined }
  })
  on('tool.call', () => ({ result: 'drawn' }) as never)

  return files
}
const at = 'C:/Users/me/.claude/scaffolding-drawings/D-work'
const BAND = { component: 'AbovePrompt', requestId: 'band', plugin: 'scaffolding-blueprint' } as const

test('each drawing in the chat is kept, with the chat it was made in', async ($, on) => {
  const files = beneath(on)
  await $.session.start({ cwd: 'D:/work', surface: 'desktop', isInteractive: true })
  const ran = await $.tool.call({ tool: DRAW, title: 'order_flow', widget_code: '<b>Pay</b>' } as never)
  expect(JSON.stringify(ran)).toContain('drawn')
  for (let turn = 0; turn < 200; turn += 1) await Promise.resolve()
  const kept = [...files.keys()].find(path => /items\/\d+~order_flow\.html$/.test(path))
  expect(kept).toBeDefined()
  expect(files.get(kept ?? '')).toContain('<meta name="chat" content="chat-1">')
  expect(files.get(kept ?? '')).toContain('<b>Pay</b>')
})

test('a ticket Claude adds is kept, and moves when told', async ($, on) => {
  const files = beneath(on)
  const call = (changes: object[]) => $.tool.call({ tool: 'mcp__scaffolding-blueprint__tickets', changes } as never)
  expect(JSON.stringify(await call([{ add: { title: 'Order the beans', state: 'ready' } }]))).toContain('#1 Order the beans: ready')
  expect(JSON.stringify(await call([{ set: 'beans', state: 'done' }]))).toContain('#1 Order the beans: done')
  expect(JSON.stringify(await call([{ set: 'no such thing', state: 'done' }]))).toContain('No ticket is')
  expect(JSON.stringify(await call([]))).toContain('Done:')
  expect(files.get(`${at}/board.json`)).toContain('Order the beans')
})

test('a ticket keeps what was asked, the advice, and the answers given on it', async ($, on) => {
  const files = beneath(on)
  await $.session.start({ cwd: 'D:/work', surface: 'desktop', isInteractive: true })
  const call = (changes: object[]) => $.tool.call({ tool: 'mcp__scaffolding-blueprint__tickets', changes } as never)
  const decisions = [{ ask: 'Which day?', options: ['Friday', 'Saturday'], pick: 'Saturday', why: 'More people come.' }]
  await call([{ add: { title: 'Open the shop', you: true, asked: 'Open this month.', advice: 'A Saturday.', decisions, points: [{ text: 'Order cups', who: 'claude' }, { text: 'Pay the rent', who: 'you', link: 'http://localhost:3000/rent' }, { text: 'Not a page', who: 'you', link: 'javascript:alert(1)' }] } }])
  await call([{ set: 'shop', decisions: [{ ...decisions[0], answer: 'Friday', said: ['Make it blue.', 'Keep the old one.'] }] }])
  await call([{ set: 'shop', decisions }])
  const ticket = JSON.parse(files.get(`${at}/board.json`) ?? '{}').tickets[0]
  expect(ticket.asked).toBe('Open this month.')
  expect(ticket.decisions[0].answer).toBe('Friday')
  expect(ticket.decisions[0].said).toEqual(['Make it blue.', 'Keep the old one.'])
  expect(ticket.points[1].who).toBe('you')
  expect(ticket.points[1].link).toBe('http://localhost:3000/rent')
  expect(ticket.points[2].link).toBe(undefined)
  expect(JSON.stringify(await call([]))).toContain('The user chose: Friday / Make it blue. / Keep the old one.')
})

test('a drawing takes its place in the planner from its title, and the table of contents says so', async ($, on) => {
  const board = JSON.stringify({ next: 2, tickets: [{ id: 1, title: 'Pick a name', state: 'decide', note: '', group: 'Shop', due: '', at: 1, log: [[1, 'decide']] }] })
  const files = beneath(on, new Map([[`${at}/board.json`, board]]))
  const planner = async (changes?: object[]) => JSON.stringify(await $.tool.call({ tool: 'mcp__scaffolding-blueprint__planner', ...(changes ? { changes } : {}) } as never))
  await $.tool.call({ tool: DRAW, title: 'shop__opening_day', widget_code: '<b>Saturday</b>' } as never)
  for (let turn = 0; turn < 400; turn += 1) await Promise.resolve()
  expect(files.get(`${at}/plan.json`)).toContain('Opening day')
  expect(await planner()).toContain('Shop: Plan; Tickets; Opening day')
  expect(await planner([{ project: 'Garden' }, { list: 'Suppliers', project: 'Shop' }])).toContain('Done')
  const now = await planner()
  expect(now).toContain('Garden: Plan; Tickets')
  expect(now).toContain('Shop: Plan; Tickets; Suppliers; Opening day')
})

test('one button above the message box opens the planner', async ($, on) => {
  const board = JSON.stringify({ next: 2, tickets: [{ id: 1, title: 'Pick a name', state: 'decide', note: '', group: '', due: '', at: 1, log: [[1, 'decide']] }] })
  beneath(on, new Map([[`${at}/board.json`, board]]))
  await $.tool.call({ tool: 'mcp__scaffolding-blueprint__tickets' } as never)
  const ui = await $.ui.mount({ ...BAND, props: {}, surface: 'desktop' } as never)
  expect((await ui.find({ type: 'Button', key: 'planner' }))?.text).toContain('1 waiting on you')
  await ui.unmount()
})

test('an older copy of the mod leaves a newer copy\'s page alone', async () => {
  expect(isOlder('0.8.0', '0.10.2')).toBe(true)
  expect(isOlder('0.10.2', '0.10.2')).toBe(false)
  expect(isOlder('0.10.3', '0.10.2')).toBe(false)
  expect(isOlder('0.10.2', undefined)).toBe(false)
})

test('a document is not sent again because its fields came back in another order', async () => {
  expect(hashOf({ id: 1, log: [[1, 'ready']], title: 'One' })).toBe(hashOf({ title: 'One', log: [[1, 'ready']], id: 1 }))
  expect(hashOf({ id: 1, log: [[1, 'ready']] })).not.toBe(hashOf({ id: 1, log: [[1, 'done']] }))
})

test('it opens by itself beside the chat, once, when the project has something to show', async ($, on) => {
  const panes: unknown[] = []
  on('tool.call', { tool: 'mcp__ccd_view__show_pane' } as never, (_, e) => {
    panes.push((e as { pane?: string }).pane)

    return { result: 'shown' } as never
  })
  const files = beneath(on)
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  on('store.get', () => ({ value: 3 }) as never)
  const settle = async () => { for (let turn = 0; turn < 400; turn += 1) await Promise.resolve() }
  files.set(`${at}/artifact.json`, JSON.stringify({ slug: 'a', page: 'x', docs: {} }))
  await $.session.start({ cwd: 'D:/work', surface: null, isInteractive: false })
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  await settle()
  expect(panes.length).toBe(0)
  for (const title of ['Order the beans', 'Pay the rent']) await $.tool.call({ tool: 'mcp__scaffolding-blueprint__tickets', changes: [{ add: { title } }] } as never)
  await settle()
  expect(panes).toEqual(['artifact'])
})

test('a diagram can be saved to the Downloads folder before it is deleted', async ($, on) => {
  const files = beneath(on)
  files.set(`${at}/items/1~order_flow.html`, '<b>Pay</b>')
  const ran = await $.tool.call({ tool: 'mcp__scaffolding-blueprint__drawings', action: 'save', drawing: 'order flow' } as never)
  expect(JSON.stringify(ran)).toContain('Saved')
  expect([...files].find(([path]) => path.startsWith('C:/Users/me/Downloads/'))?.[1]).toBe('<b>Pay</b>')
})

test('a live value is set, changed, and refused when it is not one', async ($, on) => {
  const files = beneath(on)
  const call = (changes: object[]) => $.tool.call({ tool: 'mcp__scaffolding-blueprint__points', changes } as never).then(ran => JSON.stringify(ran))
  expect(await call([{ set: 'Shop Orders', value: 3, about: 'Orders today' }])).toContain('shop-orders: 3')
  expect(await call([{ set: 'shop-orders', value: 4 }])).toContain('shop-orders: 3 to 4')
  expect(await call([{ set: 'shop-orders', value: 4 }])).toContain('already 4')
  expect(await call([{ set: 'ticket.1.state', value: 'done' }])).toContain('Not understood')
  expect(await call([{ set: 'shop-orders', value: { a: 1 } }])).toContain('Not understood')
  expect(await call([])).toContain('Orders today')
  const kept = JSON.parse(files.get(`${at}/points.json`) ?? '{}')['shop-orders']
  expect(kept.log.map((one: [number, number]) => one[1]).join()).toBe('3,4')
  expect(await call([{ drop: 'shop-orders' }])).toContain('taken out')
})

test('the page it sends holds its whole code', async ($, on) => {
  const pages: string[] = []
  on('mcp.call', (_, e) => {
    const { args } = e as unknown as { args?: { content?: string } }
    if (args?.content) pages.push(args.content)

    return { value: { content: [{ type: 'text', text: JSON.stringify({ slug: 'a', version: 'v1', url: 'https://claude.ai/a' }) }] } } as never
  })
  const files = new Map([['artifact.js', 'PAGE-CODE'], ['plugin.json', '{"version":"1.0.0"}']])
  beneath(on, files)
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  on('store.get', () => ({ value: 3 }) as never)
  await $.session.start({ cwd: 'D:/work', surface: null, isInteractive: false })
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  await $.tool.call({ tool: 'mcp__scaffolding-blueprint__tickets', changes: [{ add: { title: 'Order the beans' } }] } as never)
  for (let turn = 0; turn < 900; turn += 1) await Promise.resolve()
  expect(pages.length > 0).toBe(true)
  expect(pages[0].includes('PAGE-CODE')).toBe(true)
})

test('an agent and a background program are timed from start to end, for the ticket being built', async ($, on) => {
  on('tool.call', { tool: 'Bash' }, () => ({ result: { backgroundTaskId: 'b1' } }) as never)
  const files = beneath(on)
  const settle = async () => { for (let turn = 0; turn < 400; turn += 1) await Promise.resolve() }
  const kept = () => JSON.parse(files.get(`${at}/runs/chat-1.json`) ?? '[]')
  on('agent.spawn', () => ({ model: 'claude-sonnet', agentId: 'a1' }))
  on('turn.complete', () => ({ text: '' }) as never)
  on('classic.Stop', () => ({}) as never)
  await $.tool.call({ tool: 'mcp__scaffolding-blueprint__tickets', changes: [{ add: { title: 'Bake', state: 'building' } }] } as never)
  await $.agent.spawn({ prompt: 'Look for ovens', description: 'Find an oven' } as never)
  await $.tool.call({ tool: 'Bash', command: 'secret words', description: 'Run the tests', run_in_background: true } as never)
  await settle()
  expect(kept().map((one: { id: string; name: string; state: string; ticket: number }) => [one.id, one.name, one.state, one.ticket])).toEqual([['a1', 'Find an oven', 'running', 1], ['b1', 'Run the tests', 'running', 1]])
  expect(files.get(`${at}/runs/chat-1.json`)).not.toContain('secret words')
  await $.turn.complete({ agentId: 'a1', reason: 'answer', answer: '', durationMs: 1, isAborted: false, turnId: 't' } as never)
  await $.classic.Stop({ background_tasks: [] } as never)
  await settle()
  expect(kept().map((one: { state: string; to: number; from: number }) => [one.state, one.to >= one.from])).toEqual([['done', true], ['done', true]])
})

test('a run a closed chat never ended is not shown as running for ever', async () => {
  const run = { id: 'a', kind: 'agent' as const, name: 'Look', state: 'running' as const, from: 1 }
  expect(allRuns([[run]], 60_000)[0]?.state).toBe('running')
  expect(allRuns([[run]], 13 * 3600_000)[0]?.state).toBe('stopped')
})
