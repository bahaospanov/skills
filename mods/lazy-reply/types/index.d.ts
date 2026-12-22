export type Option = { label: string; prompt: string; recommended?: true }
export type Offer = { question: string; options: readonly Option[] }

declare module 'claude-code' {
  interface PluginState {
    'lazy-reply': { offer: Offer | null; focused: string | null }
  }
}
