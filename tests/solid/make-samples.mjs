import { writeFileSync } from 'node:fs';
const s = {};
s.flow = { kind: 'flow', items: [
  { id: 'visit', label: 'Visit the app', state: 'done' },
  { id: 'form', label: 'Sign-in form', note: 'Email and password, or a provider', state: 'done' },
  { id: 'pw', label: 'Check password', state: 'done' },
  { id: 'oauth', label: 'Sign in with Google', note: 'Opens the provider in the browser', state: 'building' },
  { id: 'code', label: 'Two-factor code', state: 'testing' },
  { id: 'session', label: 'Start session', state: 'ready' },
  { id: 'home', label: 'Dashboard', state: 'design' },
  { id: 'lock', label: 'Too many tries', state: 'waiting' } ],
  links: [ { from: 'visit', to: 'form' }, { from: 'form', to: 'pw' }, { from: 'form', to: 'oauth', label: 'provider' }, { from: 'pw', to: 'code' }, { from: 'oauth', to: 'session' }, { from: 'code', to: 'session' }, { from: 'session', to: 'home' }, { from: 'pw', to: 'lock', label: '5 fails' }, { from: 'lock', to: 'form' } ] };
s.tree = { kind: 'tree', root: { label: 'projects', note: 'The workspace folder', children: [
  { label: 'scaffolding', children: [ { label: 'server', children: [ { label: 'controllers' }, { label: 'models' }, { label: 'routes' } ] }, { label: 'web', children: [ { label: 'pages' }, { label: 'components' } ] }, { label: 'tests' } ] },
  { label: 'mollama', children: [ { label: 'server' }, { label: 'desktop' } ] },
  { label: 'filesystem-one', children: [ { label: 'file-server' }, { label: 'file-io' } ] } ] } };
s.layers = { kind: 'layers', items: [
  { label: 'App', note: 'The pages the person sees', state: 'done' },
  { label: 'Server', note: 'Routes, rules and sign-in', state: 'testing' },
  { label: 'Database', note: 'Users and files', state: 'ready' },
  { label: 'Storage', note: 'Uploaded file bytes', state: 'design' } ] };
s.bars = { kind: 'bars', unit: 'USD', items: [
  { label: 'Jan', value: 120 }, { label: 'Feb', value: 180 }, { label: 'Mar', value: 150 }, { label: 'Apr', value: 320 }, { label: 'May', value: 410, note: 'Rented card for training' }, { label: 'Jun', value: 280 }, { label: 'Jul', value: 90 }, { label: 'Aug', value: 60 } ] };
s.timeline = { kind: 'timeline', items: [
  { label: 'Plan', when: 'Jan', state: 'done' }, { label: 'Prototype', when: 'Feb', state: 'done' }, { label: 'Alpha', when: 'Mar', state: 'done' }, { label: 'Sign-in', when: 'Apr', state: 'testing' }, { label: 'Billing', when: 'May', state: 'building', note: 'Waiting on Stripe keys' }, { label: 'Beta', when: 'Jun', state: 'waiting' }, { label: 'Release', when: 'Jul', state: 'design' } ] };
// stress
const items = Array.from({ length: 40 }, (_, i) => ({ id: 'n' + i, label: 'Step ' + (i + 1), state: ['done', 'ready', 'building', 'testing', 'waiting', 'design'][i % 6] }));
const links = [];
for (let i = 1; i < 40; i++) links.push({ from: 'n' + (i < 12 ? i - 1 : Math.floor(i / 2)), to: 'n' + i });
for (let i = 5; i < 40; i += 6) links.push({ from: 'n' + i, to: 'n' + Math.min(39, i + 9) });
s.flow40 = { kind: 'flow', items, links };
s.one = { kind: 'flow', items: [{ id: 'a', label: 'Only step', state: 'ready' }], links: [] };
s.long = { kind: 'flow', items: [
  { id: 'a', label: 'A very long label that would not fit in any block at all, ever' }, { id: 'b', label: 'Another extremely long name for a step in the middle' }, { id: 'c', label: 'Short' }, { id: 'd', label: 'Wrap-around reviewer approval before merge to main' } ],
  links: [ { from: 'a', to: 'b', label: 'this link has a long label too' }, { from: 'b', to: 'c' }, { from: 'a', to: 'd' }, { from: 'd', to: 'c' } ] };
s.bars12 = { kind: 'bars', items: Array.from({ length: 12 }, (_, i) => ({ label: ['January','February','March','April','May','June','July','August','September','October','November','December'][i], value: [3,5,2,8,13,21,34,21,13,8,5,2][i] * 100 })), unit: 'ms' };
s.tree40 = { kind: 'tree', root: { label: 'root', children: Array.from({ length: 6 }, (_, i) => ({ label: 'Branch ' + (i + 1), children: Array.from({ length: i < 5 ? 5 : 3 }, (_, j) => ({ label: `Leaf ${i + 1}.${j + 1}` })) })) } };
s.bad = { kind: 'flow', items: [{ id: 'a', label: 'x' }], links: [{ from: 'a', to: 'zzz' }] };
writeFileSync('samples.json', JSON.stringify(s, null, 1));
