// The planner's one theme, Blueprint, written as Scaffolding's own token document is (see its theme.gallery.js): a palette
// of twelve colours for the blue sheet and one for the night sheet. Scaffolding's colorVars works out the text, label and
// edge colours, so the planner reads the same variable names Scaffolding's components do.
import { colorVars } from './theme.compiler.mjs'

const palette = colors => Object.fromEntries(['background', 'surface', 'surfaceAccent', 'border', 'text', 'textContrast', 'primary', 'secondary', 'tertiary', 'success', 'warning', 'error'].map((key, i) => [key, colors[i]]))

export const BLUEPRINT = {
  light: palette(['#14539C', '#10478A', '#0C3B75', '#82B4E3', '#F2F8FF', '#0F4380', '#FFFFFF', '#FFD97A', '#B5E4FF', '#A9F0C0', '#FFD97A', '#FFC6BD']),
  dark: palette(['#061D3D', '#0A2850', '#0F3464', '#3F74AB', '#E3EFFD', '#061D3D', '#FFFFFF', '#FFD166', '#9BDBFF', '#9BE8B4', '#FFD166', '#FFB3A7']),
}

const FONTS = ['chakra-petch@5.3.1/latin-400', 'chakra-petch@5.3.1/latin-500', 'chakra-petch@5.3.1/latin-600', 'share-tech-mono@5.3.1/latin-400']
export const fontLinks = FONTS.map(one => `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/${one}.css">`).join('\n')

// What a chat drawing and the planner call each colour, read from the theme's variables. Both sheets are dark ground.
const ROLES =
  '--surface-0:var(--background-color);--surface-1:var(--surface-color);--surface-2:var(--surface-accent-color);--bg-neutral:color-mix(in srgb,var(--text-color) 9%,transparent);--text-primary:var(--text-color);--text-secondary:color-mix(in srgb,var(--text-color) 50%,var(--text-muted));--border:var(--border-color);--border-strong:color-mix(in srgb,var(--text-color) 45%,transparent);--border-stronger:var(--control-border-color);--fill-accent:var(--primary-color);--on-accent:var(--primary-contrast-color);--bg-accent:color-mix(in srgb,var(--primary-color) 14%,transparent);--text-accent:var(--primary-text-color);--bg-success:color-mix(in srgb,var(--success-color) 16%,transparent);--text-success:var(--success-text-color);--bg-warning:color-mix(in srgb,var(--warning-color) 18%,transparent);--text-warning:var(--warning-text-color);--bg-danger:color-mix(in srgb,var(--error-color) 16%,transparent);--text-danger:var(--error-text-color);--bg-design:color-mix(in srgb,var(--secondary-color) 16%,transparent);--text-design:var(--secondary-text-color);--bg-testing:color-mix(in srgb,var(--tertiary-color) 16%,transparent);--text-testing:var(--tertiary-text-color);--bg-purple:var(--bg-testing);--text-purple:var(--text-testing);--shade:var(--shadow-color);--radius:0px;--font-sans:"Chakra Petch",system-ui,-apple-system,"Segoe UI",sans-serif;--font-mono:"Share Tech Mono",ui-monospace,Consolas,monospace;--font-voice:var(--font-sans);--sheet:linear-gradient(color-mix(in srgb,var(--text-color) 9%,transparent) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,color-mix(in srgb,var(--text-color) 9%,transparent) 1px,transparent 1px) 0 0/24px 24px;color-scheme:dark'

/** The blue sheet, and the night one for a dark system or data-theme="dark", unless light is asked for. */
export const themeCss = () => {
  const [light, dark] = [colorVars(BLUEPRINT.light, false), colorVars(BLUEPRINT.dark, true)]

  return `:root{${light}${ROLES}}\n@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${dark}}}\n:root[data-theme=dark]{${dark}}\n`
}
