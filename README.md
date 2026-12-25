# magpie-mcp

An MCP server that lets a coding agent ask for design parts, and get only the ones a screen needs.

[![Recording of the demo page. A banking welcome screen draws its logo and scrambles its headline. Then the 13 server requests behind it replay one by one, next to a token meter. It ends on a chart: 744 tokens for each brief, against 10,082 for the whole catalog.](docs/assets/demo.webp)](https://ng-sama.github.io/magpie-mcp/demo/)

*A replay of recorded run 6, at 1.3x speed. [Open the live demo](https://ng-sama.github.io/magpie-mcp/demo/).*

## Problem

Coding agents tend to make generic interfaces. They guess the colors, the spacing and the motion.
A design system fixes that, but it is expensive to load. The catalog records here come to about 10,082 tokens, before any readme or source file.

## Approach

The server holds the catalog and the agent asks questions. Short cards come first, and more detail only on request.
Most answers have a token budget. When the server leaves something out, it says so.

```mermaid
flowchart LR
  A[Coding agent] -->|MCP over stdio| B[src/server.ts<br/>7 tools, no logic]
  B --> C[src/core<br/>routing, search, budgets,<br/>cache, rate limit]
  C --> D[Catalog<br/>styles, palettes, modules,<br/>rules, skills]
  C --> E[usage.jsonl<br/>1 line per call]
```

| Tool | What it does |
| --- | --- |
| `route_brief` | Start here. For a design brief: parts, rules and skill sections to read, with token costs. |
| `search_entries` | Short cards, best first. Cut at `max_tokens`. |
| `get_entry` | One entry at 4 detail levels: card, manifest, readme, files. Names the next level. |
| `get_palette` | Color tokens as CSS variables or JSON. |
| `read_skill` | The outline of a copied design skill, or 1 section of it. |
| `check_tokens` | Lists colors and `--variables` in a snippet that a palette does not define. |
| `usage_report` | Calls, errors, tokens, cache hit rate, latency. |

The catalog has 49 design elements, 22 rules and 13 skills:

- 12 styles, palettes and modules that the owner wrote, taken from a private design toolkit. You do not need that toolkit.
- 15 parts of [Anime.js](https://github.com/juliangarnier/anime) and 22 React components of the [Pxlkit UI kit](https://github.com/joangeldelarosa/pxlkit). Both are npm dependencies.
- 22 short design rules, and 13 published design skills. The text of 6 skills is copied here with its licences.

## Quick start

You need Node.js and pnpm.

```sh
git clone https://github.com/NG-sama/magpie-mcp.git
cd magpie-mcp
pnpm install
```

**Claude Code, in this repo:** open the folder and approve the `magpie` server. `.mcp.json` sets it up, and the `magpie-design` skill tells the session how to use it.

**Claude Code, in another project:** run this there, with your own path.

```sh
claude mcp add magpie -- /path/to/magpie-mcp/node_modules/.bin/tsx /path/to/magpie-mcp/src/index.ts
```

**Any other MCP host that starts stdio servers:** most read a config of this shape.

```json
{
  "mcpServers": {
    "magpie": {
      "command": "/path/to/magpie-mcp/node_modules/.bin/tsx",
      "args": ["/path/to/magpie-mcp/src/index.ts"]
    }
  }
}
```

Then ask for a screen. A good first call is `route_brief` with the brief in plain words.

## Results, and their limits

| For each of 23 design briefs | Tokens | Right entry in the top 3 |
| --- | --- | --- |
| Read all 49 design elements | 10,082 | not applicable |
| 1 search and 3 cards | 744 mean, 798 p95 | 23 of 23 |

MRR is 0.96. MRR shows how near the top the right entry ranks; 1.0 is best. The source is [eval/results.md](eval/results.md).

- **Synonyms fail.** `route_brief` picks the right route for 15 of 15 briefs in catalog words, and for 0 of 15 that ask for the same things in other words.
  Claude wrote those pairs and avoided the matching words on purpose, so 0 is a worst case. The source is [eval/route-results.md](eval/route-results.md).
- **The labels are a draft.** Claude wrote most of them after it read the entries, so the score is probably too high.
- **Token counts are estimates.** They are bytes / 4, not a tokenizer count.
- **"Read all" is a size, not a run.** No agent worked that way.
- **Each recorded brief and server version has 1 run.** That is enough to find bugs. It does not prove that designs got better.

## What failed, and what changed

I recorded agents that used the server, fixed what broke, and ran them again. [docs/EVALUATION.md](docs/EVALUATION.md) has every run.

1. **Search matched the word "in".** "Gentle fade in rise card entrance" returned a drag module first, so the agent gave up on the library.
   Search now has stopwords, and prefix matches need 4 or more letters.
2. **A pointer to the docs is not documentation.** The agent got a link, then wrote the API calls from memory.
   The `readme` level now returns the real type signatures from the installed package.
3. **A name that looks like a path gets used as one.** The entry is `animejs-animate`, but the folder is `animation`. The agent guessed, and the page broke.
   Cards now show the `import` path.

## Observability

A server that promises to save tokens has to show what it spends.

**Usage log.** Each tool call adds 1 JSON line to `usage.jsonl`, also when the call fails or is refused. Set `MAGPIE_USAGE_FILE` to move the file.
A line holds the tool, client, result, latency, estimated tokens and cache hit. It does not hold the query or the answer. An error message can name the slug that was asked for.

```json
{"ts":"2026-12-24T21:03:40.694Z","tool":"get_entry","client":"mcp-stdio","ok":true,"latencyMs":3.7,"tokensOut":395,"cacheHit":true}
```

**`usage_report`.** The agent can read the totals during a session. This is real output, with line breaks added.
I replayed the 13 requests of run 6 twice against 1 server, over stdio:

```json
{
  "calls": 26, "errors": 0, "tokensOut": 8068,
  "cacheHitRate": 0.11538461538461539,
  "p50Ms": 0.26, "p95Ms": 4.66,
  "byTool": { "search_entries": 6, "get_palette": 2, "get_entry": 16, "check_tokens": 2 },
  "estimate": "tokens are bytes / 4", "_tokens_est": 54
}
```

- **Cache hit rate** counts all calls, but only `readme` reads use the file cache. Here, 3 of 26 calls hit: the 3 readme reads of the second pass.
  The key includes the file's modified time, so an edited file is read again.
- **Token budgets** apply to `search_entries`, `get_entry`, `route_brief` and `read_skill`, through `max_tokens`.
  An answer says what it dropped or that it was cut. Search always returns at least 1 card.
- **Rate limit:** 30 calls in a burst, then 5 per second. I sent 40 searches at once. 30 passed and 10 were refused with "Rate limit reached. Retry in 196 ms."
  Refused calls are in the log as `rate_limited`.
- **Limits:** the report covers 1 server process and starts at zero on restart. The log file stays. There is no dashboard or alert.

## What it does not do

- It does not generate or judge designs. It gives parts and checks colors against a palette.
- It does not understand synonyms. Routing matches whole words. A brief with no match gets the general `build` route.
- It has no HTTP endpoint and no authentication. It runs locally over stdio.
- It is reference code, not a production service.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the server on stdio. |
| `pnpm typecheck`, `pnpm test` | Checks the types, and runs 56 tests. One starts the real server over stdio. |
| `pnpm eval` | Writes `eval/results.md`. |
| `pnpm eval:route` | Scores `route_brief` and writes `eval/route-results.md`. |
| `pnpm eval:count` | Measures tokens through OpenRouter. It costs money and needs a key. See [docs/EVALUATION.md](docs/EVALUATION.md). |
| `pnpm demo` | Serves the demo at http://127.0.0.1:8780/demo/. |
| `pnpm preview` | Shows the Pxlkit components at http://127.0.0.1:8781/. |

## More

- [docs/DECISIONS.md](docs/DECISIONS.md): the main choices, why, and what they cost.
- [docs/EVALUATION.md](docs/EVALUATION.md): all 8 agent runs and the search eval.
- [docs/DESIGN.md](docs/DESIGN.md): architecture, sources and open items.

## Licence

The owner's code and the entries in `sample-registry/` are under the MIT licence. See `LICENSE`.
`skills/vendor/` and other third-party parts keep their own licences. See `THIRD_PARTY_NOTICES.md`.
