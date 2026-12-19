# magpie-mcp

An MCP server that serves a design toolkit to agents.
It has token-budgeted answers, a file cache, a rate limit, a usage log and an eval set.

It serves design elements from 3 sources, plus rules and design skills, through 1 interface:

- `sample-registry/`: 12 styles, modules and palettes that the owner wrote.
  They come from `magpie-css-ui`, the owner's private design toolkit. You do not need that repo. The server reads only the files in this repo and the installed npm packages.
- `src/sources/animejs/`: 15 parts of [Anime.js](https://github.com/juliangarnier/anime) (MIT), pulled as an npm package.
- `src/sources/rules/` and `src/sources/skills/`: 22 design rules and a catalog of 13 design skills.
- `src/sources/pxlkit/`: 22 React components of the [Pxlkit UI kit](https://github.com/joangeldelarosa/pxlkit) (MIT code), pulled as an npm package. Components only, no icons. They need React and Tailwind CSS v4.

Status: the core, 7 tools and a replay demo page work. 6 real agent runs are in `demo/traces/`. Run `pnpm demo` and open http://127.0.0.1:8780/demo/. See `docs/DESIGN.md`.
The demo also works on GitHub Pages, at `/magpie-mcp/demo/`. There it loads Anime.js from the jsDelivr CDN.
The page has 3 tabs: the idea, the experiment and the gains. The **Theme** button switches between the 3 styles of `sample-registry/`. Each style has its own layout, with 7 palettes in total.
A link can open a theme, for example `?theme=noir-dusk`. The page loads 4 fonts from Google Fonts.

## Design routing

Start with `route_brief`. It names the parts, rules and skill sections for a task. `read_skill` then returns 1 section at a time.
The repo copies the Markdown of 6 published design skills into `skills/vendor/`, with their licences. See `THIRD_PARTY_NOTICES.md`.
In Claude Code, open this repo: `.mcp.json` offers the server, and the `magpie-design` skill tells the session how to use it.

## Tools

| Tool | What it does |
| --- | --- |
| `route_brief` | For a design brief: parts, rules and skill sections to read. |
| `read_skill` | Outline or 1 section of a copied skill. |
| `search_entries` | Short cards, best first. Cut at `max_tokens`. |
| `get_entry` | One entry at 4 detail levels: card, manifest, readme, files. Says the next level. |
| `get_palette` | Color tokens as CSS variables or JSON. |
| `check_tokens` | Lists colors and `--variables` in a snippet that a palette does not define. |
| `usage_report` | Calls, errors, tokens, cache hit rate, latency. |

## Commands

- `pnpm install`
- `pnpm dev` runs the server on stdio.
- `pnpm typecheck`
- `pnpm test` (51 tests, including one that starts the real server over stdio)
- `pnpm eval` writes `eval/results.md` (token counts are estimates)
- `pnpm eval:count` measures the same texts through OpenRouter and writes `eval/counts.md`. It costs money.
  Put `OPENROUTER_API_KEY=...` in `.env` (Git ignores it). Set a spending limit on the key. Without a key, the command only shows its plan.
- `pnpm preview` shows the Pxlkit components at http://127.0.0.1:8781/

## What the recorded runs showed

I ran `claude -p` against the server 4 times with design briefs. The traces are in `demo/traces/`.

- **Run 1 found a real bug.** The search "gentle fade in rise card entrance" returned `animejs-draggable` first. The word "in" matched almost every entry as a prefix. The agent gave up on Anime.js and wrote a CSS keyframe.
- **The fix:** stopwords, a minimum prefix length, and tags such as `fade` and `entrance` on the Anime.js entries. The 3 queries from that run are now eval briefs `b21` to `b23`. The tags were tuned on b21, so b21 is a training case.
- **Run 2:** the search found `animejs-animate`. The agent still chose a CSS keyframe. That is a fair choice for a simple fade.
- **Run 3:** a brief that needs SVG drawing and text motion picked `noir-glass` plus `animejs-svg` and `animejs-text`. Two systems, one answer. But the `readme` level returned only a pointer, so the agent wrote the Anime.js calls from memory.
- **The fix:** for Anime.js entries, `readme` now returns the real `.d.ts` signatures from the installed package, for example `createDrawable(selector, start?, end?)` in 285 tokens.
- **Run 4:** the agent read those signatures, but its page is broken. It imported `animate/index.js`. The real folder is `animation`. The entry slug and the import path differ, and the search card did not show the path.
- **The fix:** search cards and entry cards now show `import`.
- **Run 5:** the page works in a headless browser: the lines draw and the headline scrambles. The agent tried to read the shared option types with `Grep`, `Bash` and `Read`. All 3 were disabled.
- **The fix:** `readme` now also returns the shared option types with their comments, for example the named character sets of `scrambleText`.
- **Run 6:** the page works. 4 shapes draw and the headline scrambles, then shows "Money, made calm."

Runs 3 and 4 stay in the demo as they happened, with their errors.

- **Run 7 (pxlkit, not in the demo):** a brief for a React code-entry screen. The agent read the readme of 4 pxlkit entries and wrote 1 TSX file.
  The file passes `tsc --strict` against the installed package. A made-up prop value fails the same check.
  To try it: run `pnpm preview` and open http://127.0.0.1:8781/. The preview loads 3 fonts from Google Fonts.
  In a headless browser, a wrong code shows the error, and the fake check accepts `123456`.

- **Run 8 (routing, not in the demo):** the welcome screen brief of run 6. The agent called `route_brief` first, then read 1 section of a copied skill.
  Its page works in a headless browser: 2 logo lines draw, and the headline scrambles, then settles.
  It used about 4,931 server tokens. Run 6 used 3,668. Routing added design guidance here. It did not save tokens.
  1 run for each brief is too few to say that the design got better.

Each run cost about $0.07 to $0.14 (the run's own `total_cost_usd`).

## Eval (draft labels)

On 23 briefs, the tools use about 744 tokens per brief (mean). Reading all 49 design elements costs about 10,082.
The right entry is in the top 3 for 23 of 23 briefs. MRR is 0.96. MRR shows how near the top the right entry ranks; 1.0 is best.
Usage metadata made both numbers larger: cards now say when to use and avoid an entry (563 to 744 tokens).
MRR rose from 0.93. That is weak evidence, because Claude wrote the `use` text after it had seen the briefs.
No brief tests the pxlkit entries, the rules or the skills.
The 6 recorded runs and the demo's token meter use the older catalog of 27 entries.
**Treat this as a draft:** Claude wrote 20 labels after it read the entries, and tuned the search on 1 of the others. Token counts are bytes / 4 estimates.

## Licence

This repo is public for viewing only. It has no open-source licence, and all rights are reserved.
You may read the code here. Ask the owner before you reuse the code or the entries in `sample-registry/`.
Third-party parts keep their own licences. See `THIRD_PARTY_NOTICES.md`.
