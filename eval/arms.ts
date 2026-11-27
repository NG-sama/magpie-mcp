// The 2 arms of the eval, as the exact texts that each arm reads.
// eval/run.ts estimates their size. eval/count.ts measures it.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ROOT } from "../src/bootstrap.js";
import type { MagpieCore } from "../src/core/service.js";
import type { Entry } from "../src/core/types.js";

export interface Brief { id: string; brief: string; expect: string[]; min_hits?: number; filters?: { category?: Entry["category"]; source?: string } }

export async function loadBriefs(): Promise<Brief[]> {
  return (JSON.parse(await readFile(path.join(ROOT, "eval/briefs.json"), "utf8")) as { briefs: Brief[] }).briefs;
}

/** Baseline arm: an agent that reads all design elements for every brief. Rules and skills are left out, as the server arm does not search them. */
export function catalogText(core: MagpieCore): { text: string; entries: number } {
  const all = (core as unknown as { opts: { registry: { entries: Array<{ category: string }> } } }).opts.registry.entries
    .filter((e) => e.category !== "rule" && e.category !== "skill");
  return { text: JSON.stringify(all), entries: all.length };
}

/** Server arm: 1 search answer, then the card of each of the top 3 results. */
export async function runBrief(core: MagpieCore, b: Brief) {
  const s = await core.searchEntries({ query: b.brief, filters: b.filters, maxTokens: 400 }, `eval-${b.id}`);
  const top3 = s.data.cards.slice(0, 3).map((c) => c.slug);
  const texts = [JSON.stringify(s.data)];
  let estimate = s.tokens;
  for (const slug of top3) {
    const card = await core.getEntry({ slug, detail: "card" }, `eval-${b.id}`);
    texts.push(JSON.stringify(card.data));
    estimate += card.tokens;
  }
  return { cards: s.data.cards, top3, texts, estimate };
}
