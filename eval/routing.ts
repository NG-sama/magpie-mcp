// The route_brief eval: the brief sets and the score of 1 answer.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ROOT } from "../src/bootstrap.js";
import type { MagpieCore } from "../src/core/service.js";

export interface RouteBrief { id: string; brief: string; routes: string[]; entries: string[] }
interface Pair { id: string; plain: string; synonym: string; routes: string[]; entries: string[] }

const readJson = async <T>(file: string) => JSON.parse(await readFile(path.join(ROOT, "eval", file), "utf8")) as T;

/** The sets stay apart, because only the blind set comes from a person who has not seen the catalog. */
export async function loadRouteSets(): Promise<Array<{ name: string; briefs: RouteBrief[] }>> {
  const { pairs } = await readJson<{ pairs: Pair[] }>("route-briefs.json");
  const { briefs: blind } = await readJson<{ briefs: RouteBrief[] }>("blind-briefs.json");
  const side = (key: "plain" | "synonym") => pairs.map((p) => ({ id: `${p.id}-${key}`, brief: p[key], routes: p.routes, entries: p.entries }));
  return [
    { name: "Catalog words (by Claude)", briefs: side("plain") },
    { name: "Synonyms (by Claude)", briefs: side("synonym") },
    { name: "Blind briefs (by a person)", briefs: blind },
  ];
}

export async function scoreRoute(core: MagpieCore, b: RouteBrief) {
  const { data, tokens } = await core.routeBrief({ brief: b.brief }, `eval-${b.id}`);
  const routes = data.routes.map((r) => r.id);
  const entries = [...data.elements.styles, ...data.elements.palettes, ...data.elements.modules].map((e) => e.slug);
  return {
    id: b.id,
    brief: b.brief,
    routes,
    entries,
    text: JSON.stringify(data),
    tokens,
    routeHit: b.routes.some((r) => routes.includes(r)),
    /** null: the catalog has no entry that fits, so there is nothing to find. */
    entryHit: b.entries.length ? b.entries.some((e) => entries.includes(e)) : null,
    /** No word matched, so route_brief fell back to the default route. */
    fallback: data.routes.every((r) => r.matched_words.length === 0),
  };
}
