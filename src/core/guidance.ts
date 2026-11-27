import { readFile } from "node:fs/promises";
import type { Entry } from "./types.js";
import type { Registry } from "./registry.js";

type Guidance = Pick<Entry, "useWhen" | "avoidWhen" | "pairsWith">;

/**
 * Merges usage guidance into entries by slug. One file holds it for all sources, so a person can review it in one place.
 * A slug that does not exist is an error, so the file cannot go stale without notice.
 */
export async function applyGuidance(registry: Registry, file: string): Promise<void> {
  const { entries } = JSON.parse(await readFile(file, "utf8")) as { entries: Record<string, Guidance> };
  for (const [slug, g] of Object.entries(entries)) {
    const e = registry.bySlug.get(slug);
    if (!e) throw new Error(`Guidance names an unknown slug "${slug}".`);
    Object.assign(e, g);
  }
  for (const e of registry.entries) {
    for (const other of e.pairsWith ?? []) {
      if (!registry.bySlug.has(other)) throw new Error(`"${e.slug}" pairs with an unknown slug "${other}".`);
    }
  }
}
