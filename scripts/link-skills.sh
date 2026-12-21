#!/usr/bin/env bash
set -euo pipefail

# Adapted from mattpocock/skills scripts/link-skills.sh (MIT).

# An exported CDPATH makes cd print the directory, doubling it in REPO.
REPO="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"

all=()
in_progress=()
while IFS= read -r -d '' skill_md; do
  src="$(dirname "$skill_md")"
  all+=("$src")
  case "$src" in "$REPO/skills/in-progress/"*) in_progress+=("$src") ;; esac
done < <(find "$REPO/skills" -name SKILL.md -not -path '*/node_modules/*' -print0)

plugin_installed() {
  command -v claude >/dev/null &&
    claude plugin list --json 2>/dev/null | node -e '
      const list = JSON.parse(require("fs").readFileSync(0, "utf8"));
      process.exit(list.some((p) => p.id.startsWith("bahaospanov-skills@") && p.scope === "user" && p.enabled) ? 0 : 1);'
}

link() {
  local dest="$1" target src
  shift
  # A destination that is itself a symlink into this repo would make the
  # per-skill links land inside the repo's own skills/ tree.
  if [ -L "$dest" ]; then
    resolved="$(readlink -f "$dest")"
    case "$resolved" in
      "$REPO"|"$REPO"/*)
        echo "error: $dest is a symlink into this repo ($resolved)." >&2
        echo "Remove it (rm \"$dest\") and re-run; the script recreates it as a real dir." >&2
        exit 1
        ;;
    esac
  fi

  mkdir -p "$dest"

  for target in "$dest"/*; do
    if [ -L "$target" ] && [[ "$(readlink "$target")" == "$REPO/skills/"* ]]; then
      rm "$target"
    fi
  done

  for src in "$@"; do
    target="$dest/$(basename "$src")"
    if [ -e "$target" ] && [ ! -L "$target" ]; then
      rm -rf "$target"
    fi
    ln -sfn "$src" "$target"
  done
  echo "$dest: $# skills linked"
}

link "$HOME/.agents/skills" "${all[@]}"
if plugin_installed; then
  echo "bahaospanov-skills plugin installed for the user: ~/.claude/skills gets only skills/in-progress"
  link "$HOME/.claude/skills" ${in_progress[@]+"${in_progress[@]}"}
else
  link "$HOME/.claude/skills" "${all[@]}"
fi
