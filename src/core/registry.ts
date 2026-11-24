import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Entry, SourceAdapter } from "./types.js";

/** Reads the generated registry.json of a folder. Entries keep their path relative to that folder. */
export function folderSource(id: string, root: string): SourceAdapter {
  return {
    id,
    async load(): Promise<Entry[]> {
      const raw = JSON.parse(await readFile(path.join(root, "registry.json"), "utf8")) as { entries: Entry[] };
      return raw.entries;
    },
  };
}

export interface Registry {
  entries: Entry[];
  bySlug: Map<string, Entry>;
  roots: Map<string, string>;
  adapters: Map<string, SourceAdapter>;
}

/** Loads every source. A slug that appears twice is an error, so a source cannot hide another one. */
export async function loadRegistry(sources: SourceAdapter[], roots: Record<string, string> = {}): Promise<Registry> {
  const entries: Entry[] = [];
  const bySlug = new Map<string, Entry>();
  for (const s of sources) {
    for (const e of await s.load()) {
      if (bySlug.has(e.slug)) throw new Error(`Duplicate slug "${e.slug}" from source "${s.id}"`);
      const full = { ...e, sourceId: s.id };
      bySlug.set(e.slug, full);
      entries.push(full);
    }
  }
  return { entries, bySlug, roots: new Map(Object.entries(roots)), adapters: new Map(sources.map((s) => [s.id, s])) };
}
