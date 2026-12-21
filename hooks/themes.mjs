// The planner's themes, one for each place it can sit, written as Scaffolding theme token documents (see its
// theme.gallery.js): a palette of twelve colours, one variant written and the other beside it. Each is compiled with
// Scaffolding's own colorVars, so its text, label and edge colours are worked out the same way, and the page reads the
// same variable names Scaffolding's components do; artifact.css maps them to the planner's roles in one place.
import { colorVars } from './theme.compiler.mjs'

const palette = colors => Object.fromEntries(['background', 'surface', 'surfaceAccent', 'border', 'text', 'textContrast', 'primary', 'secondary', 'tertiary', 'success', 'warning', 'error'].map((key, i) => [key, colors[i]]))
const theme = (slug, source, darkMode, colors, other) => ({ slug, source, tokens: { darkMode, colors: palette(colors), other: palette(other) } })

const LIGHT_STATES = ['#0a7a20', '#8a5d00', '#c22a2b']
const DARK_STATES = ['#3cbf55', '#f2a600', '#ec4647']

export const THEMES = [
  theme('claude', 'the planner\'s own look, beside Claude\'s Artifacts panel', false,
    ['#f4f4f2', '#ffffff', '#ffffff', '#dcdcda', '#1a1a1a', '#ffffff', '#1f6ed4', '#534ab7', '#0f6e56', ...LIGHT_STATES],
    ['#0b0b0b', '#191919', '#1f1f1f', '#2b2b2b', '#efefef', '#ffffff', '#338ced', '#7f77dd', '#1d9e75', ...DARK_STATES]),
  theme('chatgpt', 'ChatGPT web app neutrals (#f9f9f9, #212121, #171717, #ececec) and its blue link', false,
    ['#f9f9f9', '#ffffff', '#ffffff', '#e3e3e3', '#0d0d0d', '#ffffff', '#0169cc', '#5d5d5d', '#10a37f', ...LIGHT_STATES],
    ['#171717', '#212121', '#2f2f2f', '#3a3a3a', '#ececec', '#ffffff', '#0169cc', '#b4b4b4', '#19c37d', ...DARK_STATES]),
  theme('gemini', 'Google Material 3 as used on gemini.google.com: surface #f0f4f9 and #1e1f20, primary #0b57d0 and #a8c7fa', false,
    ['#f0f4f9', '#ffffff', '#ffffff', '#dde3ea', '#1f1f1f', '#ffffff', '#0b57d0', '#6b4fa0', '#146c2e', ...LIGHT_STATES],
    ['#1e1f20', '#131314', '#1e1f20', '#37393b', '#e3e3e3', '#ffffff', '#4c8df6', '#c58af9', '#6dd58c', ...DARK_STATES]),
  theme('vscode', 'VS Code Light Modern and Dark Modern, the built-in themes Copilot Chat sits in', false,
    ['#f8f8f8', '#ffffff', '#ffffff', '#e5e5e5', '#3b3b3b', '#ffffff', '#005fb8', '#6f42c1', '#1a7f64', ...LIGHT_STATES],
    ['#181818', '#1f1f1f', '#252526', '#2b2b2b', '#cccccc', '#ffffff', '#0078d4', '#b180d7', '#4ec9b0', ...DARK_STATES]),
  theme('cursor', 'cursor.com: cream #f2f1ed, ink #26251e, orange #f54e00 deepened to read', false,
    ['#f2f1ed', '#f7f7f4', '#ffffff', '#dddbd2', '#26251e', '#ffffff', '#cc3d00', '#5a5953', '#187a5a', ...LIGHT_STATES],
    ['#14120b', '#1b1913', '#26251e', '#37352c', '#edecec', '#ffffff', '#cc3d00', '#a8a69c', '#4cc38a', ...DARK_STATES]),
  theme('v0', 'Vercel Geist: grays #fafafa and #171717, dark #000 and #0a0a0a, blue #0070f3 deepened to read', false,
    ['#fafafa', '#ffffff', '#ffffff', '#eaeaea', '#171717', '#ffffff', '#0068d6', '#7928ca', '#0a7a4f', ...LIGHT_STATES],
    ['#000000', '#0a0a0a', '#111111', '#2e2e2e', '#ededed', '#ffffff', '#0068d6', '#bf7af0', '#3ecf8e', ...DARK_STATES])
]

export const HOSTS = THEMES.map(one => one.slug)

/** Every theme as CSS: light under data-host, dark for a dark system or data-theme="dark", unless light is asked for. */
export const themeCss = () => THEMES.map(({ slug, source, tokens }) => {
  const [light, dark] = [colorVars(tokens.colors, false), colorVars(tokens.other, true)]
  const at = `:root[data-host=${slug}]`
  return `/* ${slug}: ${source} */\n${at}{${light}}\n@media(prefers-color-scheme:dark){${at}:not([data-theme=light]){${dark}}}\n${at}[data-theme=dark]{${dark}}\n`
}).join('')
