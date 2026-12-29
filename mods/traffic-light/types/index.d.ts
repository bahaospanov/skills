export type Color = 'green' | 'yellow' | 'red'
export type Light = { color: Color; reason: string; headline?: string }
export type Forge = 'github' | 'gitlab'
// A project on its forge (undefined when the host is neither), and the checkout GitLab credentials are looked up from.
export type Repo = { forge: Forge | undefined; host: string; path: string; dir: string | undefined }
export type Push = { repo: Repo; branch: string; sha: string; at: string }
// The feature branch last seen in a checkout, found by its PR once that checkout is removed.
export type Seen = { dir: string; repo: Repo; branch: string }

declare module 'claude-code' {
  interface PluginState {
    'traffic-light': {
      light: Light | null
      pr: string | null
      workDir: string | null
      sides: readonly string[]
      lastPush: Push | null
      spent: readonly string[]
      started: boolean
      seen: Seen | null
      // For other mods: the merged PR's URL or the pushed commit the light is green for, null while it isn't, a turn
      // runs, Claude is asking, or no work has started.
      done: string | null
    }
  }
}
