# Evaluation

There are 3 kinds of evidence: recorded agent runs, which find bugs, and 2 evals, for search and for routing, which catch regressions.
None of them proves that the designs got better.

## Recorded runs

I ran `claude -p` against the server with design briefs. When a run showed a problem, I fixed the server and ran again.
Clean traces of runs 1 to 6 are in [demo/traces/](../demo/traces/), and the [demo](https://ng-sama.github.io/magpie-mcp/demo/) replays them.
Runs 3 and 4 stay there as they happened, with their errors.

| Run | Brief | Calls | Server tokens (estimate) | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | Savings card | 7 | 1,147 | $0.077 | Works, without Anime.js |
| 2 | Savings card | 6 | 890 | $0.070 | Works, without Anime.js |
| 3 | Welcome screen | 9 | 1,221 | $0.080 | Motion fails |
| 4 | Welcome screen | 11 | 2,543 | $0.124 | Motion fails |
| 5 | Welcome screen | 14 | 3,411 | $0.129 | Works |
| 6 | Welcome screen | 13 | 3,668 | $0.137 | Works |

Cost is the run's own `total_cost_usd`. These runs used an older catalog of 27 entries, about 4,632 tokens. The demo's token meter uses the same number.

### Run 1: a search bug

The search "gentle fade in rise card entrance" returned `animejs-draggable` first. The word "in" matched almost every entry as a prefix.
The agent gave up on Anime.js and wrote a CSS keyframe.

**Fix:** stopwords, a minimum prefix length, and tags such as `fade` and `entrance` on the Anime.js entries.
The 3 queries from this run are now eval briefs `b21` to `b23`. The tags were tuned on `b21`, so `b21` is a training case.

### Run 2: the fix worked, the choice did not change

The search found `animejs-animate`. The agent still chose a CSS keyframe. That is a fair choice for a simple fade.

### Run 3: API calls from memory

A brief that needs SVG drawing and text motion led to a glass style plus `animejs-svg` and `animejs-text`: 2 sources in 1 answer.
But the `readme` level returned only a pointer, so the agent wrote the Anime.js calls from memory.

**Fix:** for Anime.js entries, `readme` returns the real `.d.ts` signatures from the installed package, for example `createDrawable(selector, start?, end?)`.

### Run 4: a guessed import path

The agent read those signatures, but its page is broken. It imported `animate/index.js`. The real folder is `animation`.
The entry slug and the import path differ, and the search card did not show the path.

**Fix:** search cards and entry cards show `import`.

### Run 5: works, with missing types

The page works in a headless browser: the lines draw and the headline scrambles.
The agent tried to read the shared option types with `Grep`, `Bash` and `Read`. All 3 were disabled.

**Fix:** `readme` also returns the shared option types with their comments, for example the named character sets of `scrambleText`.

### Run 6: works

4 shapes draw and the headline scrambles, then shows "Money, made calm."

### Run 7: a React screen (no trace in the repo)

The brief was a code-entry screen in React. The agent read the readme of 4 Pxlkit entries and wrote 1 TSX file, [preview/runs/run-07.tsx](../preview/runs/run-07.tsx).
The file passes `tsc --strict` against the installed package. A made-up prop value fails the same check.
In a headless browser, a wrong code shows the error, and the fake check accepts `123456`.
To try it, run `pnpm preview` and open http://127.0.0.1:8781/. The preview loads 3 fonts from Google Fonts.

### Run 8: routing (no trace in the repo)

This was the welcome screen brief of run 6 again. The agent called `route_brief` first, then read 1 section of a copied skill.
Its page works in a headless browser: 2 logo lines draw, and the headline scrambles, then settles.
It used about 4,931 server tokens. Run 6 used 3,668. Routing added design guidance here. It did not save tokens.

## Search eval

`pnpm eval` runs the 23 briefs in [eval/briefs.json](../eval/briefs.json) and writes [eval/results.md](../eval/results.md).

| Arm | Tokens per brief | Pass at 3 |
| --- | --- | --- |
| Read the whole catalog (49 entries) | 10,082 | not applicable |
| 1 search and 3 cards | 744 mean, 798 p95 | 23 of 23 |

MRR is 0.96. MRR shows how near the top the right entry ranks; 1.0 is best.

Usage metadata raised the cost and the score. Cards now say when to use and when to avoid an entry.
The mean went from 563 to 744 tokens, and MRR from 0.93 to 0.96.
That is weak evidence, because Claude wrote the `use` text after it had seen the briefs.

### Limits

- **The labels are a draft.** Claude wrote 20 of them after it read the entries, and tuned the search on 1 of the other 3.
- **Token counts are bytes / 4 estimates.**
- **Coverage has gaps.** No search brief tests the Pxlkit entries, the rules or the skills. The routing eval below covers some Pxlkit entries.
- **The baseline is a size.** It counts the entry records and leaves out the longer readme texts. No agent ran that way.
- **The samples are small.** Each brief had 1 run for each version of the server.

## Routing eval

`pnpm eval:route` sends briefs to `route_brief` and writes [eval/route-results.md](../eval/route-results.md).
Each of 15 pairs asks for the same thing twice: once in words from the catalog, once in other words. Both sides share 1 label.

| Set | Right route | A fitting entry in the answer |
| --- | --- | --- |
| Catalog words | 15 of 15 | 12 of 12 |
| Synonyms | 0 of 15 | 4 of 12 |
| Blind briefs from a person | not measured yet | not measured yet |

Three pairs ask for advice on a page, so no entry fits them and the second column leaves them out.

**What it shows:** routing works only when the brief uses the table's words. All 15 synonym briefs fell back to the `build` route.
**What it does not show:** a typical rate. Claude knew the table and avoided its words. Claude also fixed the labels before the first run and did not change them after it.

The blind set is empty. [eval/BLIND-BRIEFS.md](../eval/BLIND-BRIEFS.md) tells how to collect about 30 briefs from a person who has not seen the catalog.
The routing and search code did not change with this eval. A fix comes after the blind score, so that the blind set stays a fair test.

## Measured token counts

`pnpm eval:count` measures the same texts through OpenRouter and writes `eval/counts.md`. It has not run with a real key yet.
It costs money. Put `OPENROUTER_API_KEY=...` in `.env` (Git ignores it), and set a spending limit on the key.
Without a key, the command only shows its plan.
