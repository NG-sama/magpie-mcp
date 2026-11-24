#!/usr/bin/env bash
# Commit checks for magpie-mcp. The commit skill runs this file.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
failed=0
run() { local n="$1"; shift; if out="$("$@" 2>&1)"; then echo "PASS $n"; else echo "FAIL $n"; echo "$out" | tail -n 40; failed=1; fi; }

run "pnpm typecheck" pnpm --silent typecheck
run "pnpm test" pnpm --silent test

# The public sample must not hold entries from private sources.
private='travel-nomad|travel-globe|country-list|colour-chapters|loud-flat-poster|curtains-clip-wipe|liquid-glass module|modules/liquid-glass|liquid-logo|playhtml'
if grep -rIlE "$private" sample-registry >/dev/null 2>&1; then
  echo "FAIL sample-registry names a private entry:"; grep -rIlE "$private" sample-registry; failed=1
else
  echo "PASS sample-registry has no private entry names"
fi
exit $failed
