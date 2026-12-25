export type Palette = Record<string, string>
export const colorVars: (colors: Palette, dark: boolean) => string
export const oppositeColors: (colors: Palette, dark: boolean) => Palette | null
export const contrast: (a: string, b: string) => number
