# Decisions

The main choices in this server, why they were made, and what each one costs. [DESIGN.md](DESIGN.md) has the full architecture.

## 1. Route briefs with fixed rules, not a model

**Choice:** `route_brief` matches whole words in the brief against [routes.json](../src/routing/routes.json), then searches the catalog.

**Why:** the same brief always gives the same answer, so a test can check it. A call needs no API key and adds no model cost.

**Trade-off:** word matching misses synonyms. A brief with no match gets the general `build` route. The route words are a draft, and no eval measures them yet.

## 2. Give detail in levels

**Choice:** `get_entry` has 4 levels: `card`, `manifest`, `readme` and `files`. Each answer names the next one. `read_skill` returns a long file's outline first, then 1 section.

**Why:** an agent rejects most entries after a short card. It should not pay for a readme to do that.

**Trade-off:** more round trips. Run 6 made 13 calls for 1 screen. An agent can also stop too early and guess, as run 4 did with an import path. The fix was to put that path on the card.

## 3. Put a token budget on the answers that can grow

**Choice:** search, entries, routes and skills take `max_tokens` and have a default. Over budget, the server drops the lowest results or cuts the text, and says so.

**Why:** the caller pays for each token. A silent cut would look like a complete answer.

**Trade-off:** counts are bytes / 4 estimates, so a budget is approximate. It is also not a hard ceiling: search always returns 1 card, and a route keeps its skill list. A cut can land in the middle of a type definition.

## 4. Keep all logic in `src/core`

**Choice:** the MCP server only defines schemas and calls 1 core method for each tool. Rate limit, timing and the usage line are in 1 wrapper in the core.

**Why:** no tool can skip the log or the limit. Tests can call the core without a transport, and an HTTP front door could reuse it.

**Trade-off:** 1 more layer for a server that has only 1 front door today.

## 5. Read API docs from the installed package

**Choice:** for Anime.js and Pxlkit entries, the `readme` level reads the types from `node_modules`. It is not hand-written text.

**Why:** in run 3, a pointer to the docs led the agent to write calls from memory. Types from the installed version match the code that will run.

**Trade-off:** each package needs its own adapter, and a new release can change its file layout. Types are also longer than a written summary.

## 6. Copy skill text at a pinned commit, with its licence

**Choice:** 6 published skills are copied into `skills/vendor/`. Each one has a pinned commit, a licence file and a hash for each file. Only Markdown and licence files are copied.

**Why:** skill text is instructions that this project did not write. A pin means that it changes only when someone reads the diff, and a test fails if a file changes. `read_skill` serves only locked files and adds a caution.

**Trade-off:** copies get old, and updates are manual. The text was searched for hidden characters and known bad patterns, but it was not fully read. 7 of the 13 skills in the catalog are pointers only, some because of an unclear licence or a script hook.

## 7. Keep the failed runs

**Choice:** runs 3 and 4 stay in the demo with their broken pages.

**Why:** they are the evidence for the fixes. [EVALUATION.md](EVALUATION.md) links each failure to the change that it caused. A list of only good runs would hide how the server got here.

**Trade-off:** a visitor can open a broken page first. The demo labels those runs "Motion fails".
