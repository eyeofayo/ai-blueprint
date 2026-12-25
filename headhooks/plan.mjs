// The planner's table of contents: which project and page each drawing belongs to, the ticket pages people add, and the
// pages every project has from the start. One file for a folder, plan.json, read and changed by the panel and by Claude.
export const ALL = 'Everything'
const clean = (value, most = 60) => String(value ?? '').replace(/[_\s]+/g, ' ').trim().slice(0, most)
const upper = text => (text ? text[0].toUpperCase() + text.slice(1) : '')
const same = (a, b) => a.toLowerCase() === b.toLowerCase()

export const readPlan = raw => {
  try {
    const plan = JSON.parse(raw)

    return { projects: Array.isArray(plan.projects) ? plan.projects.map(one => clean(one)).filter(Boolean) : [], place: plan.place && typeof plan.place === 'object' ? plan.place : {}, lists: Array.isArray(plan.lists) ? plan.lists : [], edited: Number(plan.edited) || 0 }
  } catch {
    return { projects: [], place: {}, lists: [], edited: 0 }
  }
}

/** "shop__opening_day" names its own place: the page Opening day of the project Shop. */
export const placeOf = title => {
  const [project, ...rest] = String(title ?? '').split('__')

  return rest.length && clean(project) && clean(rest.join(' ')) ? { project: upper(clean(project)), page: upper(clean(rest.join(' '))) } : undefined
}
export const projectsOf = (plan, board) => {
  const names = [...plan.projects, ...board.tickets.map(one => one.group), ...Object.values(plan.place).map(one => one.project)].map(one => clean(one)).filter(one => one && !same(one, ALL))

  const much = name => board.tickets.filter(one => same(clean(one.group), name)).length

  // The project with the most in it comes first.
  return names.filter((one, at) => names.findIndex(each => same(each, one)) === at).sort((a, b) => much(b) - much(a))
}

/** One change: `{ project }` adds one, `{ list: name, project }` adds a ticket page, `{ place: drawing, project, page }` moves a drawing, `{ drop: name, project }` takes a ticket page out, and `{ drop: name }` a project nothing belongs to. */
export const changePlan = (plan, change) => {
  const project = upper(clean(change.project))
  if (change.list !== undefined) {
    const name = upper(clean(change.list))
    if (!name || !project) return false
    if (!plan.lists.some(one => same(one.name, name) && same(one.project, project))) plan.lists.push({ project, name })
  } else if (change.place !== undefined) {
    const name = String(change.place).replace(/^\d+~/, '')
    if (!name || !project) return false
    plan.place[name] = { project, page: upper(clean(change.page)) || upper(clean(name)) }
  } else if (change.drop !== undefined) {
    if (project) plan.lists = plan.lists.filter(one => !(same(one.name, clean(change.drop)) && same(one.project, project)))
    else plan.projects = plan.projects.filter(one => !same(one, clean(change.drop)))
  } else if (project) {
    if (!plan.projects.some(one => same(one, project))) plan.projects.push(project)
  } else return false

  return true
}

/** Every project with its pages, in the order they are shown. A page drawn again keeps its earlier versions behind it. */
export const contents = (plan, board, items) => {
  const projects = projectsOf(plan, board)
  const whose = one => {
    const name = one.id.slice(one.id.indexOf('~') + 1)
    if (plan.place[name]) return plan.place[name]
    const ticket = board.tickets.find(each => each.group && (each.drawings ?? []).some(id => id.slice(id.indexOf('~') + 1) === name))
    const words = name.toLowerCase().replace(/_/g, ' ')
    const named = projects.filter(each => words.includes(each.toLowerCase())).sort((a, b) => b.length - a.length)[0]

    return { project: ticket?.group || named || ALL, page: one.title }
  }
  const book = new Map([
    [ALL, [{ kind: 'projects', name: 'Projects' }, { kind: 'bubble', name: 'Bubble' }]],
    ...projects.map(project => [project, [
      { kind: 'plan', name: 'Plan' },
      { kind: 'tickets', name: 'Tickets' },
      ...plan.lists.filter(one => same(one.project, project)).map(one => ({ kind: 'list', name: one.name })),
    ]]),
  ])
  for (const one of items) {
    const { project, page } = whose(one)
    const pages = book.get([...book.keys()].find(each => same(each, project)) ?? ALL)
    const there = pages.find(each => each.kind === 'drawing' && same(each.name, page))
    const version = { id: one.id, when: one.when, stamp: one.stamp, here: one.here }
    if (there) there.versions.push(version)
    else pages.push({ kind: 'drawing', name: page, versions: [version] })
  }

  return [...book].map(([name, pages]) => ({ name, pages }))
}
