import { BLUEPRINT } from '../hooks/themes.mjs'
import { colorVars, contrast } from '../hooks/theme.compiler.mjs'

let bad = 0
for (const [mode, colors] of Object.entries(BLUEPRINT)) {
  const v = Object.fromEntries([...colorVars(colors, mode === 'dark').matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]))
  const fills = ['background-color', 'surface-color', 'surface-accent-color'].map(k => v[k])
  for (const t of ['text-color', 'text-muted', 'primary-text-color', 'secondary-text-color', 'tertiary-text-color', 'success-text-color', 'warning-text-color', 'error-text-color'])
    for (const f of fills) if (contrast(v[t], f) < 4.5) { bad++; console.log(`${mode}: ${t} ${v[t]} on ${f} ${contrast(v[t], f).toFixed(2)}`) }
  for (const k of ['primary', 'secondary', 'tertiary', 'success', 'warning', 'error']) if (contrast(v[`${k}-contrast-color`], v[`${k}-color`]) < 4.5) { bad++; console.log(`${mode}: label on ${k} ${contrast(v[`${k}-contrast-color`], v[`${k}-color`]).toFixed(2)}`) }
}
console.log(bad ? `${bad} below 4.5:1` : 'Blueprint, both sheets: every text and label colour is 4.5:1 or better')
process.exit(bad ? 1 : 0)
