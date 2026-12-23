import type { ForgeWait } from '../types'

const WATCH = /\bgh\s+(?:run\s+watch|event\s+listen|pr\s+checks\b[^;|&]*--watch)\b|\bglab\s+ci\s+status\b[^;|&]*--live\b/
const READ = /\bgh\s+(?:run|pr)\s+(?:view|list|checks|status)\b|\bglab\s+(?:ci|mr)\s|\/(?:pipelines|merge_requests|pulls|actions\/runs)\b/
const CHANGE = /\bgh\s+pr\s+(?:checks|view)\s+(\d+)|\bglab\s+mr\s+view\s+(\d+)|\/(?:merge_requests|pulls?)\/(\d+)/
const REPO = /\s(?:-R|--repo)[\s=]+["']?([\w./-]+)/

// What a command that only waits for a PR, an MR or a pipeline names of it; undefined for any other command.
export const forgeWait = (command: string): ForgeWait | undefined => {
  if (!WATCH.test(command) && !(READ.test(command) && /\bsleep\s/.test(command))) return undefined
  const change = CHANGE.exec(command)?.slice(1).find(Boolean)
  const repo = REPO.exec(command)?.[1]
  return { ...(change === undefined ? {} : { change }), ...(repo === undefined ? {} : { repo }) }
}

export const isSameWait = ({ change, repo }: ForgeWait, trackedUrl: string | null) => {
  if (trackedUrl === null) return true
  if (change !== undefined && !trackedUrl.endsWith(`/${change}`)) return false
  return repo === undefined || trackedUrl.toLowerCase().includes(`/${repo.toLowerCase()}/`)
}
