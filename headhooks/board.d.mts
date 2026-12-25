import type { Board, Ticket } from '../types'

export const STATES: [string, string, string, string][]
export const readBoard: (raw: string) => Board
export const findTicket: (board: Board, name: unknown) => Ticket | undefined
export const changeBoard: (board: Board, change: Record<string, unknown>, now?: number) => Ticket | undefined
export const boardText: (board: Board) => string
