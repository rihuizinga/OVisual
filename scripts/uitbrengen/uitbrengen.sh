#!/bin/bash
# uitbrengen.sh "<tak of commit>|<bericht>" ... : voegt samen in een eigen map, laat GitHub alles controleren
# en zet main pas om als die controle groen is. De eigen map en de lokale main blijven ongemoeid.
set -u
[ $# -gt 0 ] || { echo "STOP: geef minstens één tak"; exit 1; }
cd "$(git rev-parse --show-toplevel)" || exit 1
map=$(mktemp -d); tak=""
opruimen() { git worktree remove --force "$map" 2>/dev/null; [ -z "$tak" ] || git push -q origin --delete "$tak" 2>/dev/null; }
trap opruimen EXIT
git fetch -q origin && git worktree add -q --detach "$map" origin/main || { echo "STOP: main ophalen lukt niet"; exit 1; }
for r in "$@"; do
  bron=${r%%|*}; git rev-parse -q --verify "origin/$bron" >/dev/null && bron="origin/$bron"
  git -C "$map" merge -q --no-ff "$bron" -m "${r#*|}" || { echo "STOP: botsing bij $bron"; git -C "$map" diff --name-only --diff-filter=U; exit 1; }
done
h=$(git -C "$map" rev-parse HEAD); tak="controle/samen-${h:0:8}"
git push -q origin "$h:refs/heads/$tak" 2>/dev/null || { echo "STOP: push naar $tak lukt niet"; tak=""; exit 1; }
echo "gecontroleerd wordt ${h:0:8}"
for _ in $(seq 120); do
  sleep 25
  uit=$(gh api "repos/{owner}/{repo}/actions/workflows/controle.yml/runs?head_sha=$h" -q '.workflow_runs[0].conclusion // ""' 2>/dev/null)
  case "$uit" in
    "") ;;
    success) git push -q origin "$h:refs/heads/main" && { echo "ONLINE ${h:0:8}"; exit 0; }; echo "STOP: main is intussen veranderd, begin opnieuw"; exit 1 ;;
    *) echo "STOP: controle op GitHub zegt $uit"; exit 1 ;;
  esac
done
echo "STOP: geen uitslag van GitHub"; exit 1
