import MiniSearch from "minisearch";
import type { Entry } from "./types.js";

export interface Card {
  slug: string;
  name: string;
  category: Entry["category"];
  summary: string;
  score: number;
  source: string;
  /** For package entries: the path to import from. The slug can differ from it. */
  import?: string;
}

export interface Filters {
  category?: Entry["category"];
  stack?: string;
  source?: string;
}

// Short function words match too many entries as prefixes ("in" matches "interaction").
const STOP = new Set(["a", "an", "the", "in", "on", "of", "to", "for", "with", "and", "or", "at", "by", "as", "is", "it", "my", "i", "that", "this", "when", "where"]);

const firstSentence = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim().slice(0, 160);

export class Index {
  private mini: MiniSearch<Entry & { id: string; text: string }>;
  private byId = new Map<string, Entry>();

  constructor(entries: Entry[]) {
    this.mini = new MiniSearch({
      fields: ["name", "tags", "text", "type", "aesthetic", "useWhen"],
      storeFields: [],
      idField: "id",
      extractField: (doc, field) => {
        const v = (doc as unknown as Record<string, unknown>)[field];
        return Array.isArray(v) ? v.join(" ") : ((v as string | undefined) ?? "");
      },
      processTerm: (term) => (STOP.has(term.toLowerCase()) ? null : term.toLowerCase()),
      searchOptions: {
        boost: { name: 3, tags: 2, type: 1.5 },
        // Prefix match only for terms of 4 or more letters. Fuzzy match only for 5 or more.
        prefix: (term) => term.length >= 4,
        fuzzy: (term) => (term.length >= 5 ? 0.15 : false),
      },
    });
    this.mini.addAll(entries.map((e) => ({ ...e, id: e.slug, text: e.description })));
    for (const e of entries) this.byId.set(e.slug, e);
  }

  search(query: string, filters: Filters = {}): Card[] {
    const hits = this.mini.search(query, {
      filter: (r) => {
        const e = this.byId.get(String(r.id));
        if (!e) return false;
        if (filters.category && e.category !== filters.category) return false;
        // Rules and skills answer a different question. They show up only when the caller asks for them.
        if (!filters.category && (e.category === "rule" || e.category === "skill")) return false;
        if (filters.stack && !(e.stack ?? []).includes(filters.stack)) return false;
        if (filters.source && e.sourceId !== filters.source) return false;
        return true;
      },
    });
    return hits.map((h) => {
      const e = this.byId.get(String(h.id))!;
      return {
        slug: e.slug,
        name: e.name,
        category: e.category,
        summary: firstSentence(e.description),
        score: Math.round(h.score * 100) / 100,
        source: e.sourceId ?? "",
        ...(e.importPath ? { import: e.importPath } : {}),
      };
    });
  }
}
