// `type` is the engine's word for the task: shell, subagent, monitor, workflow or another.
// `output` is the file a command holds open while it lives; `endsBy`, a monitor's deadline.
export type Item = {
  id: string
  type: string
  label: string
  startedAt: number
  output?: string
  endsBy?: number
  forge?: ForgeWait
}
export type ForgeWait = { change?: string; repo?: string }
// `at` is set for a one-time wakeup, absent for a repeating one.
export type Wakeup = { schedule: string; at?: number }

declare module 'claude-code' {
  interface PluginState {
    'in-flight': { items: readonly Item[]; wakeups: readonly Wakeup[]; clock: number }
  }
}
