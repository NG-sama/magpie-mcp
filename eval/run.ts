// Eval: do the server's tools find the right entry, and what do they cost in tokens?
// Run: pnpm eval
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { createCore, ROOT } from "../src/bootstrap.js";
import { estimateTokens } from "../src/core/tokens.js";
import { catalogText, loadBriefs, runBrief } from "./arms.js";

const briefs = await loadBriefs();
const core = await createCore();
const catalog = catalogText(core);
const baselineTokens = estimateTokens(catalog.text);

const rows = [];
for (const b of briefs) {
  const { cards, top3, estimate: tokens } = await runBrief(core, b);
  const hits = b.expect.filter((e) => top3.includes(e)).length;
  const need = b.min_hits ?? 1;
  const rank = cards.findIndex((c) => b.expect.includes(c.slug));
  rows.push({ id: b.id, pass: hits >= need, recall3: hits / Math.min(b.expect.length, 3), rr: rank >= 0 ? 1 / (rank + 1) : 0, tokens, top3 });
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const tk = rows.map((r) => r.tokens).sort((a, b) => a - b);
const summary = {
  briefs: rows.length,
  passAt3: rows.filter((r) => r.pass).length / rows.length,
  mrr: mean(rows.map((r) => r.rr)),
  tokensMean: Math.round(mean(tk)),
  tokensP95: tk[Math.floor(0.95 * (tk.length - 1))],
  baselineTokens,
  entries: catalog.entries,
  tokenNote: "bytes / 4 estimate, not an exact count",
};
const md = [
  "# Eval results",
  "",
  "Labels are a DRAFT written by Claude. See eval/briefs.json.",
  "",
  "| Arm | Tokens per brief | Pass at 3 |",
  "| --- | --- | --- |",
  `| Read the whole catalog (${catalog.entries} entries) | ${baselineTokens} | not applicable |`,
  `| magpie-mcp: search + 3 cards | ${summary.tokensMean} mean, ${summary.tokensP95} p95 | ${(summary.passAt3 * 100).toFixed(0)}% (${rows.filter((r) => r.pass).length} of ${rows.length}) |`,
  "",
  `MRR ${summary.mrr.toFixed(2)}. Token counts are bytes / 4 estimates.`,
  "",
  "## Misses",
  ...rows.filter((r) => !r.pass).map((r) => `- ${r.id}: top 3 was ${r.top3.join(", ")}`),
  "",
].join("\n");
await writeFile(path.join(ROOT, "eval/results.md"), md);
// The demo compares its recorded runs with the catalog size at recording time.
// Write a new baseline only when you record new runs: pnpm eval --write-baseline
if (process.argv.includes("--write-baseline")) {
  await writeFile(path.join(ROOT, "demo/baseline.json"), JSON.stringify({ entries: catalog.entries, baselineTokens, tokenNote: summary.tokenNote }, null, 2));
}
await writeFile(path.join(ROOT, "eval/results.json"), JSON.stringify({ summary, rows }, null, 2));
console.log(md);
