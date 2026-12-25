export type Drawing = { id: string; title: string; when: string }
/** One run of words in a drawing: where it sits, what it says, and the piece it is part of. */
export type Word = { p: string; i: number; t: string; g: string }
export type Edits = {
  words: { p: string; i: number; from: string; to: string }[]
  notes: { x: number; y: number; t: string }[]
  moves: Record<string, number[]>
  gone: string[]
  ends: Record<string, number[]>
}
export type Ticket = { id: number; title: string; state: string; note: string; group: string; page?: string; due: string; at: number; log: [number, string][]; drawings?: string[]; points?: { text: string; done: boolean; who?: 'you' | 'claude'; link?: string }[]; asked?: string; advice?: string; decisions?: { ask: string; options: string[]; pick?: string; why?: string; answer?: string }[]; you?: boolean; reply?: string; edited?: number }
/** What goes where in the planner: projects added by hand, the place of a drawing, and the ticket pages people added. */
export type Plan = { projects: string[]; place: Record<string, { project: string; page: string }>; lists: { project: string; name: string }[]; edited?: number }
export type Project = { name: string; pages: { kind: string; name: string; versions?: { id: string; when: string; stamp: number }[] }[] }
/** A named value drawings read: what it is now, when it last changed, and its last changes. */
export type Points = Record<string, { value: string | number | boolean; at: number; about?: string; log: [number, string | number | boolean][] }>
/** An agent or a program a chat ran: when it started, how it ended, and the ticket it was for. */
export type Run = { id: string; kind: 'agent' | 'program'; name: string; state: 'running' | 'done' | 'failed' | 'stopped'; from: number; to?: number; model?: string; ticket?: number }
export type Board = { next: number; tickets: Ticket[]; reviews: Record<string, { verdict: string; note: string; at: number }> }

declare module 'claude-code' {
  interface PluginState {
    'scaffolding-blueprint': {
      about: Shaped<{ drawings: number; tickets: number; yours: number; weight: number }>
      freeing: Shaped<boolean>
    }
  }
}
