#!/bin/bash
# usage: watch.sh [+]<name>=<report file> ...   (+name: only its report counts)
# env: WATCH_BASE (origin branch to watch), WATCH_QUIET (minutes, 10), WATCH_SETTLE (seconds, 90), WATCH_HOURS (4)
set -u
mark=$(mktemp) seen=$(mktemp -d)
trap 'rm -rf "$mark" "$seen"' EXIT
base=${WATCH_BASE:-} first=
head_of() { git ls-remote origin "refs/heads/$base" 2>/dev/null | cut -c1-8; }
[ -n "$base" ] && first=$(head_of)

events() {
  local list out="" pair name report s head n
  list=$(herdr agent list 2>/dev/null | python3 -I -c '
import json,sys
for a in json.load(sys.stdin)["result"]["agents"]: print(a.get("name","-"), a["agent_status"])' 2>/dev/null) || return 1
  [ -n "$list" ] || return 1
  if [ -n "$base" ]; then
    head=$(head_of)
    [ -n "$head" ] && [ "$head" != "$first" ] && out="${out}$base moved from $first to $head\n"
  fi
  for pair in "$@"; do
    name=${pair%%=*} report=${pair#*=}
    [ "$report" -nt "$mark" ] && out="${out}${name#+}: report written $report\n"
    case $name in +*) continue ;; esac
    s=$(printf '%s\n' "$list" | awk -v n="$name" '$1==n{print $2}')
    case $s in
      working) rm -f "$seen/$name" ;;
      blocked) out="${out}$name: blocked, asks something\n" ;;
      "") out="${out}$name: gone\n" ;;
      *)
        echo x >> "$seen/$name"
        n=$(wc -l < "$seen/$name")
        [ "$n" -ge "${WATCH_QUIET:-10}" ] && out="${out}$name: quiet for $n min\n" ;;
    esac
  done
  printf '%b' "$out"
}

for _ in $(seq 1 $((${WATCH_HOURS:-4} * 60))); do
  sleep 60
  out=$(events "$@") || continue
  [ -n "$out" ] || continue
  sleep "${WATCH_SETTLE:-90}"
  later=$(events "$@") && [ -n "$later" ] && out=$later
  printf '%s\n' "$out"
  date '+%Y-%m-%d %H:%M'
  exit 0
done
echo "${WATCH_HOURS:-4} hours passed, nothing to report"
