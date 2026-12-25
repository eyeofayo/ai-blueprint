import type { Run } from '../types'

export const cleanRuns: (list: unknown) => Run[]
export const readRuns: (raw: string) => Run[]
export const allRuns: (files: Run[][], now?: number) => Run[]
