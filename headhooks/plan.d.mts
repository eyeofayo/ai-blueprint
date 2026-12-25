import type { Board, Drawing, Plan, Project } from '../types'

export const ALL: string
export const readPlan: (raw: string) => Plan
export const placeOf: (title: unknown) => { project: string; page: string } | undefined
export const projectsOf: (plan: Plan, board: Board) => string[]
export const changePlan: (plan: Plan, change: Record<string, unknown>) => boolean
export const contents: (plan: Plan, board: Board, items: (Drawing & { stamp: number })[]) => Project[]
