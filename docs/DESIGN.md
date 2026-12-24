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
| Routing | `src/core/route.ts` | Matches a brief to routes by whole words. |
| Copied skills | `src/core/vendor.ts` | Lists locked files, splits Markdown into sections, refuses other paths. |
| Core service | `src/core/service.ts` | The 7 methods. Wraps each one with rate limit, timing and usage line. |
| MCP server | `src/server.ts` | 7 tools with zod schemas. |

## Tools

| Tool | Answer |
| --- | --- |
| `search_entries` | Short cards, best first, cut at `max_tokens`. Says how many it dropped. |
| `get_entry` | One entry at a level: `card`, `manifest`, `readme` or `files`. Names the next level. |
| `get_palette` | Color tokens as CSS variables or JSON. |
| `check_tokens` | Problems in a snippet: colors and `--variables` that the palette does not define. |
| `route_brief` | For a design brief: matching parts, rules and the skill sections to read, with token costs. Start here. |
| `read_skill` | The outline of a copied skill file, or 1 section of it. |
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
- Skills (`category: "skill"`) are 13 design skills that other people publish. The repo copies the text of 6 of them.
- A search with no category leaves out rules and skills, so they do not crowd out design elements.

## Routing

`route_brief` uses fixed rules, not a model, so the same brief always gives the same answer and a test can check it.

1. `src/routing/routes.json` lists routes: build, motion, polish, review, accessibility, component and landing.
   A route matches whole words in the brief. The 2 best routes win. With no match, the build route is used.
2. It searches styles, palettes and modules with the brief.
3. It searches rules with the brief and the route's rule words.
4. It returns the skill sections of the route, each with its token cost. It does not return their text.
5. Over budget, it drops the lowest rules first, then modules, and says how many.

Limits: word matching misses synonyms, and the route words, reads and reasons are a draft.
No eval measures routing yet.

`.claude/skills/magpie-design/SKILL.md` is this repo's own skill. It tells a Claude Code session in this repo to start
with `route_brief`. `.mcp.json` connects the server.

## Copied skill text

- `skills/vendor.json` pins each skill to a commit. `node scripts/vendor-skills.mjs` copies Markdown and licence files only.
- `skills/vendor.lock.json` holds a hash for each file. A test fails if a file changes, appears or goes missing.
- The copies are in `skills/vendor/`, not in `.claude/skills/`, so Claude Code does not load them by itself.
- `read_skill` serves only files named in the lock file, and adds a caution to each answer.
- Skill text is a set of instructions that this project did not write. It was searched for hidden characters and
  for text that tells an agent to ignore instructions or hide things. No hit was found. It was not fully read.
  Some files mention `npx` commands. Many Impeccable files mention scripts that are not copied.
- Taste Skill is not copied. Its `SKILL.md` header declares a hook that runs a script, and it depends on its scripts and assets.
- `web-design-guidelines` is not copied. Its repo states MIT in the README, but no licence file was found.

To update a skill: change its commit in `vendor.json`, run the script, read the diff, then commit.

## Lessons from 6 recorded agent runs

The traces are in `demo/traces/`. [EVALUATION.md](EVALUATION.md) lists the findings.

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

The owner chose no open-source licence. The repo is for viewing only, and all rights are reserved. `package.json` says `UNLICENSED`.
This covers the code and the 12 sample entries. Third-party parts keep their own licences.
