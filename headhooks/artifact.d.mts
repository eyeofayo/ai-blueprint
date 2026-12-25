import type { Board, Drawing, Plan, Points } from '../types'

export type Doc = Record<string, unknown>
export type Listed = { id: string; data: Doc; version: number; collection?: string; renumbered?: boolean }
export type Write = { op: 'set' | 'delete'; path: string; data?: Doc; hash?: string; ifVersion?: number }
export const SOLID: string[]
export const artifactPage: (css: string, js: string, solid?: string) => string
export const drawingDoc: (html: string, id: string, place: { project: string; page: string; stamp: number }) => Doc | undefined
export const places: (plan: Plan, board: Board, items: (Drawing & { stamp: number })[]) => Map<string, { project: string; page: string; stamp: number }>
export const docId: (id: string) => string
export const hashOf: (value: unknown) => string
export const isOlder: (mine?: string, theirs?: string) => boolean
export const docsOf: (plan: Plan, board: Board, drawings: Doc[], points?: Points) => Map<string, Doc>
export const listedDocs: (text: string) => Listed[]
export const takeBack: (board: Board, plan: Plan, remote: Listed[], now?: number) => boolean
export const writesFor: (docs: Map<string, Doc>, sent: Record<string, [string, number]>, gone?: string[]) => Write[][]
