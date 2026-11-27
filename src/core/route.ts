import { readFile } from "node:fs/promises";

export interface Read {
  slug: string;
  file: string;
  section?: string;
  why: string;
}

export interface Route {
  id: string;
  words: string[];
  ruleTerms: string;
  reads: Read[];
  /** Skills that this repo points to but does not copy. */
  pointers?: string[];
}

export interface RouteTable {
  default: string;
  routes: Route[];
}

export async function loadRoutes(file: string): Promise<RouteTable> {
  return JSON.parse(await readFile(file, "utf8")) as RouteTable;
}

/** The 2 routes that share the most whole words with the brief. No match gives the default route. */
export function matchRoutes(table: RouteTable, brief: string, limit = 2): Array<{ route: Route; matched: string[] }> {
  const words = new Set(brief.toLowerCase().match(/[a-z0-9]+/g) ?? []);
  const scored = table.routes
    .map((route) => ({ route, matched: route.words.filter((w) => words.has(w)) }))
    .filter((r) => r.matched.length)
    .sort((a, b) => b.matched.length - a.matched.length)
    .slice(0, limit);
  return scored.length ? scored : [{ route: table.routes.find((r) => r.id === table.default)!, matched: [] }];
}
