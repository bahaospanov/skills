#!/bin/bash
# usage: agent.sh start <name> <brief file> [model]   (env: AGENT_KIND, default claude; AGENT_CWD, default $PWD)
#        agent.sh say <name> <one line>
# A prompt sent right after a start can stay typed and unsubmitted: Enter is pressed again until the agent works.
set -u
state() {
  herdr agent get "$1" 2>/dev/null |
    python3 -I -c 'import json,sys; print(json.load(sys.stdin)["result"]["agent"]["agent_status"])' 2>/dev/null
}
[ $# -ge 3 ] || { sed -n 2,3p "$0"; exit 2; }
verb=$1 name=$2 text=$3
case $verb in
  start)
    [ -f "$text" ] || { echo "$name: no brief at $text"; exit 1; }
    pane=$(herdr tab create --workspace "$HERDR_WORKSPACE_ID" --cwd "${AGENT_CWD:-$PWD}" --label "$name" --no-focus |
      python3 -I -c 'import json,sys; print(json.load(sys.stdin)["result"]["root_pane"]["pane_id"])') || exit 1
    if [ -n "${4:-}" ]; then set -- --model "$4"; else set --; fi
    herdr agent start "$name" --kind "${AGENT_KIND:-claude}" --pane "$pane" --timeout 60000 -- "$@" > /dev/null || exit 1
    sleep 3
    text="Read $text and start." ;;
  say) ;;
  *) sed -n 2,3p "$0"; exit 2 ;;
esac
herdr agent prompt "$name" "$text" > /dev/null 2>&1
for _ in 1 2 3; do
  for _ in 1 2 3 4; do
    sleep 2
    [ "$(state "$name")" = working ] && { echo "$name: working"; exit 0; }
  done
  herdr agent send-keys "$name" enter > /dev/null 2>&1
done
echo "$name: NOT started, state $(state "$name")"
exit 1
