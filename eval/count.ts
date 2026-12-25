// Measure the token cost of both eval arms with a real model tokenizer, through OpenRouter.
// Needs OPENROUTER_API_KEY in .env. Costs money. Without a key, it only shows the plan.
// Run: pnpm eval:count            (optional: OPENROUTER_MODEL=anthropic/claude-haiku-5.5)
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { createCore, ROOT } from "../src/bootstrap.js";
import { estimateTokens } from "../src/core/tokens.js";
import { catalogText, loadBriefs, runBrief } from "./arms.js";
import { createCounter } from "./openrouter.js";
import { loadRouteSets, scoreRoute } from "./routing.js";

const model = process.env.OPENROUTER_MODEL ?? "anthropic/claude-sonnet-5.5";
const apiKey = process.env.OPENROUTER_API_KEY;

const core = await createCore();
const catalog = catalogText(core);
const briefs = [];
for (const b of await loadBriefs()) briefs.push({ id: b.id, ...(await runBrief(core, b)) });

const routed = [];
for (const b of (await loadRouteSets()).flatMap((s) => s.briefs)) routed.push(await scoreRoute(core, b));

const texts = new Set([catalog.text, ...briefs.flatMap((b) => b.texts), ...routed.map((r) => r.text)]);
const planned = [...texts].reduce((n, t) => n + estimateTokens(t), 0);

if (!apiKey) {
  console.log(`No OPENROUTER_API_KEY, so nothing was sent.
Plan: ${texts.size + 1} requests to ${model}, about ${planned} input tokens of text (estimate), plus a small wrapper per request.
Add OPENROUTER_API_KEY to .env, then run: pnpm eval:count`);
  process.exit(0);
}

const counter = createCounter({ apiKey, model, maxRequests: texts.size + 1 });
const baseline = await counter.count(catalog.text);
const rows = [];
for (const b of briefs) {
  let measured = 0;
  for (const t of b.texts) measured += await counter.count(t);
  rows.push({ id: b.id, measured, estimate: b.estimate });
}
const routeRows = [];
for (const r of routed) routeRows.push({ id: r.id, measured: await counter.count(r.text), estimate: r.tokens });
const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
const summary = {
  model,
  date: new Date().toISOString().slice(0, 10),
  method: "OpenRouter /api/v1/messages with max_tokens 1; usage input tokens minus a baseline request",
  requests: counter.requests,
  catalogEntries: catalog.entries,
  catalogMeasured: baseline,
  catalogEstimate: estimateTokens(catalog.text),
  briefs: rows.length,
  meanMeasured: mean(rows.map((r) => r.measured)),
  meanEstimate: mean(rows.map((r) => r.estimate)),
  routeBriefs: routeRows.length,
  routeMeanMeasured: mean(routeRows.map((r) => r.measured)),
  routeMeanEstimate: mean(routeRows.map((r) => r.estimate)),
};
const md = `# Measured token counts

Model: \`${summary.model}\`. Date: ${summary.date}. ${summary.requests} requests.
Method: ${summary.method}. The counts hold the answer texts only. They leave out tool definitions and message wrappers.
OpenRouter does not document these numbers as exact.

| Arm | Measured | Estimate (bytes / 4) |
| --- | --- | --- |
| Read the whole catalog (${summary.catalogEntries} entries) | ${summary.catalogMeasured} | ${summary.catalogEstimate} |
| magpie-mcp: search + 3 cards, mean of ${summary.briefs} briefs | ${summary.meanMeasured} | ${summary.meanEstimate} |
| magpie-mcp: 1 route_brief answer, mean of ${summary.routeBriefs} briefs | ${summary.routeMeanMeasured} | ${summary.routeMeanEstimate} |
`;
await writeFile(path.join(ROOT, "eval/counts.md"), md);
await writeFile(path.join(ROOT, "eval/counts.json"), JSON.stringify({ summary, rows, routeRows }, null, 2));
console.log(md);
