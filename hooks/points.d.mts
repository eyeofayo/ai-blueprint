import type { Points } from '../types'

export const pointName: (name: unknown) => string
export const readPoints: (raw: string) => Points
export const changePoint: (points: Points, change: Record<string, unknown>, now?: number) => string | undefined
export const pointsText: (points: Points) => string
