import { readFileSync, writeFileSync } from 'node:fs';
const K = `${process.env.USERPROFILE ?? process.env.HOME}/.claude/skills/solidline/kit/`;
const kernel = readFileSync(K + 'engine.js', 'utf8'), kit = readFileSync(K + 'solid.js', 'utf8');
const mod = readFileSync('../../live/window/solid-diagrams.js', 'utf8'), samples = readFileSync('samples.json', 'utf8');
const css = `
:root{--background-color:#14539C;--surface-color:#10478A;--surface-accent-color:#0C3B75;--text-color:#F2F8FF;--text-muted:#B5D3F2;--primary-color:#FFFFFF;--secondary-color:#FFD97A;--tertiary-color:#B5E4FF;--primary-text-color:#14539C;--border-color:#82B4E3;--success-color:#92F6B7;--warning-color:#EBD05E;--error-color:#FEC6BD;--font-sans:system-ui,Segoe UI,sans-serif}
:root[data-v=dark]{--background-color:#061D3D;--surface-color:#0A2850;--surface-accent-color:#0F3464;--text-color:#E3EFFD;--text-muted:#8FB3DE;--border-color:#3F74AB;--primary-color:#FFFFFF}
html,body{margin:0;height:100%}body{background-color:var(--background-color);background-image:linear-gradient(color-mix(in srgb,var(--text-color) 9%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--text-color) 9%,transparent) 1px,transparent 1px);background-size:24px 24px;color:var(--text-color);font:12px var(--font-sans)}
#bar{position:fixed;top:0;left:0;right:0;height:28px;padding:5px 10px;box-sizing:border-box;z-index:5;color:var(--text-muted)}
#wrap{position:absolute;top:30px;left:0;right:0;bottom:0}
#h{width:100%;height:100%}
`;
const html = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>${css}</style><div id=bar></div><div id=wrap><div id=h data-fill></div></div><script>${kernel}\n${kit}\n${mod}\nconst SAMPLES=${samples};
const q=new URLSearchParams(location.search);document.documentElement.dataset.v=q.get('v')||'blue';
const HLx=SolidEngine,Sx=SolidKit(HLx),SD=SolidDiagrams(HLx,Sx);window.__SD=SD;window.__picks=[];
window.__run=(name)=>{if(window.__d)window.__d.destroy();const d=SAMPLES[name];const f=SD.check(d);document.getElementById('bar').textContent=name+(f.length?' FAULTS: '+f.join('; '):'');if(f.length)return f;window.__d=SD.mount(document.getElementById('h'),d,{pick:p=>window.__picks.push(p),read:t=>{document.getElementById('bar').textContent=name+'  '+t}});return [];};
window.__run(q.get('s')||'flow');</script>`;
writeFileSync('test.html', html);
console.log((html.length / 1024).toFixed(0) + ' KB page');
