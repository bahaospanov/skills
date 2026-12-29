export type Closing = { pane: string; work: string; endsAt: number }

declare module 'claude-code' {
  interface PluginState {
    'agent-lifecycle': {
      closing: Closing | null
      clock: number
      // The work a close was cancelled for: only other work starts the count again.
      keptOpen: string | null
      // The names of the Herdr agents this session started.
      children: readonly string[]
    }
  }
}
