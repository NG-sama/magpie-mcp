# Design notes

## What this is

`magpie-mcp` is an MCP server that serves a design toolkit to coding agents.
The toolkit is a set of styles, modules and color palettes. An agent asks for what it needs.
The server answers with short cards first and more detail only when the agent asks.
Every answer has a token budget. Every call writes 1 usage line.

## Architecture

One core holds all logic. The MCP server is a thin front door that calls the core.

| Part | File | Job |
| --- | --- | --- |
| Registry loader | `src/core/registry.ts` | Reads entries from many sources. A repeated slug is an error. |
| Retrieval | `src/core/search.ts` | MiniSearch with field boosts. Stopwords. Prefix match only for terms of 4 or more letters. |
| Token budget | `src/core/budget.ts` | Drops the lowest results, or cuts text at a limit, and says so. |
| Cache | `src/core/files.ts` | LRU cache. The key holds the file's mtime, so an edited file misses. |
| Rate limit | `src/core/ratelimit.ts` | Token bucket for each client. The clock is a parameter, so tests need no timers. |
| Usage log | `src/core/usage.ts` | 1 JSON line per call. Also a report of calls, errors, tokens, cache hit rate and latency. |
| Token guard | `src/core/tokencheck.ts` | Lists colors and CSS variables that a palette does not define. |
| Core service | `src/core/service.ts` | The 5 methods. Wraps each one with rate limit, timing and usage line. |
| MCP server | `src/server.ts` | 5 tools with zod schemas. |

## Tools

| Tool | Answer |
| --- | --- |
| `search_entries` | Short cards, best first, cut at `max_tokens`. Says how many it dropped. |
| `get_entry` | One entry at a level: `card`, `manifest`, `readme` or `files`. Names the next level. |
| `get_palette` | Color tokens as CSS variables or JSON. |
| `check_tokens` | Problems in a snippet: colors and `--variables` that the palette does not define. |
| `usage_report` | Calls, errors, tokens, cache hit rate, latency. |

## Sources

A source gives entries to the core. See `src/sources/README.md`.

- `sample-registry/` holds 12 entries that the repo owner wrote.
- `src/sources/animejs/` describes 15 parts of Anime.js. The package is a dependency. No code is copied.
  For these entries, the `readme` level returns the real `.d.ts` signatures from the installed package.
  It also returns the shared option types that those files use, with their comments.
- `src/sources/pxlkit/` describes 22 React components of the Pxlkit UI kit. The package is a dependency.
  For these entries, the `readme` level returns the prop interface, the shared types and the accessibility notes.
  It reads them from the installed package. It serves no icons.
  These components need React and a Tailwind CSS v4 build step, so the replay demo does not render them.
  `preview/` renders them with Vite (`pnpm preview`). It shows the screen from run 7 with the agent's code unchanged, and a component gallery.

An entry whose slug differs from its import path shows an `import` field on its cards.

## Usage metadata, rules and skills

- `src/metadata/usage.json` says for each of the 49 design elements when to use it, when to avoid it and what pairs with it.
  The core merges it by slug. An unknown slug stops the server, so the file cannot go stale without notice. The text is a draft.
- `get_entry` at the `card` level shows this guidance and the entry's type.
- Rules (`category: "rule"`) are 22 short CSS and UI rules. An agent fetches only the rules that fit.
- Skills (`category: "skill"`) are 13 design skills that other people publish.
- A search with no category leaves out rules and skills, so they do not crowd out design elements.

## Lessons from 6 recorded agent runs

The traces are in `demo/traces/`. The README lists the findings.

- A search for "fade in" matched almost every entry, because "in" matched as a prefix. Fix: stopwords and a minimum prefix length.
- An agent guessed an import path that did not exist. Fix: show `import` on the cards.
- An agent wrote API calls from memory when the `readme` level gave only a pointer. Fix: serve the real signatures and option types.
- Agents said "I did not run this page". A headless browser test showed that 2 of 4 such pages were broken.

## Manifest v2 (proposal, not built)

Add these fields to each entry: `$schema`, `summary`, `use_when`, `avoid_when`, `pairs_with`, `license`,
`tokens` (the cost of each detail level, counted at build time) and `updated`.
The server could then tell an agent the cost of each detail level before the agent pays.

Patterns come from the shadcn registry (a schema-checked index), the Storybook components manifest
(metadata generated from code), Agent Skills (3 tiers of disclosure), the MCP Registry `server.json`
(a versioned `$schema`) and `llms.txt` (a cheap export).

## Eval

`pnpm eval` runs `eval/briefs.json` and writes `eval/results.md`.
It compares "search plus 3 cards" with "read the whole catalog". Token counts are bytes ÷ 4 estimates.
The labels are a draft. The author of the labels also read the entries, so the score is too high.
Add briefs that someone writes without the entries open.

## Not built yet

- Measured token counts in the results. `pnpm eval:count` is ready, but it has not run with a real key.
  OpenRouter documents no count endpoint, so the script sends small paid requests and reads the input tokens.
  It does not call the numbers exact.
- An HTTP front door.
- Manifest v2.

## Licence status

The repo has no licence yet. `package.json` says `UNLICENSED`. A licence for the 12 sample entries and for the code must be chosen before others may use them.
