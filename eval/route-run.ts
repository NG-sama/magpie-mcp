// Eval: does route_brief pick the right route, and does its answer hold an entry that fits?
// Run: pnpm eval:route
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { createCore, ROOT } from "../src/bootstrap.js";
import { loadRouteSets, scoreRoute } from "./routing.js";

const core = await createCore();
const table: string[] = [];
const misses: string[] = [];
for (const set of await loadRouteSets()) {
  if (!set.briefs.length) {
    table.push(`| ${set.name} | 0 | not measured | not measured | not measured | not measured |`);
    continue;
  }
  const rows = [];
  for (const b of set.briefs) rows.push(await scoreRoute(core, b));
  const withEntries = rows.filter((r) => r.entryHit !== null);
  const mean = Math.round(rows.reduce((n, r) => n + r.tokens, 0) / rows.length);
  table.push(`| ${set.name} | ${rows.length} | ${rows.filter((r) => r.routeHit).length} of ${rows.length} | ${withEntries.filter((r) => r.entryHit).length} of ${withEntries.length} | ${rows.filter((r) => r.fallback).length} | ${mean} |`);
  for (const r of rows.filter((x) => !x.routeHit || x.entryHit === false)) {
    const missed = [r.routeHit ? "" : `route (got ${r.routes.join(", ")})`, r.entryHit === false ? `entry (got ${r.entries.join(", ") || "none"})` : ""];
    misses.push(`- ${r.id}, "${r.brief}": missed ${missed.filter(Boolean).join(" and ")}`);
  }
}
const md = [
  "# Routing eval results",
  "",
  "Claude wrote the first 2 sets after it read the catalog. The third set needs a person. See [BLIND-BRIEFS.md](BLIND-BRIEFS.md).",
  "The synonym briefs avoid the words of the route table on purpose. Read that row as a worst case, not as a typical rate.",
  "",
  "| Set | Briefs | Right route | A fitting entry in the answer | No word matched | Tokens (bytes / 4) |",
  "| --- | --- | --- | --- | --- | --- |",
  ...table,
  "",
  "An answer holds up to 2 routes, 2 styles, 2 palettes and 4 modules. When no word matches, the route is `build`.",
  "",
  "## Misses",
  "",
  ...misses,
  "",
].join("\n");
await writeFile(path.join(ROOT, "eval/route-results.md"), md);
console.log(md);
