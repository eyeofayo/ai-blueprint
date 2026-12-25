import type { Drawing, Edits } from '../types'

export const drawingPage: (code: string, edits?: Partial<Edits>, chat?: string) => string
export const readEdits: (html: string) => Edits
export const withEdits: (html: string, edits: Edits) => string
export const nameOf: (title: string) => string
export const shownOf: (id: string) => Drawing
