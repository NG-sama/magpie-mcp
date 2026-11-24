import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Entry, SourceAdapter } from "../../core/types.js";

/**
 * Anime.js is not copied into this repo. It is a dependency: `pnpm add animejs`.
 * This adapter describes its parts as registry entries, so the MCP server can
 * offer them next to the entries from sample-registry/.
 * Credit: Anime.js by Julian Garnier, MIT. https://github.com/juliangarnier/anime
 */
const FILE = fileURLToPath(new URL("./entries.json", import.meta.url));

const require = createRequire(import.meta.url);

/** The .d.ts files that sit next to the types entry of a sub-path export, for example animejs/svg. */
async function typeFiles(importPath: string): Promise<string[]> {
  const pkgPath = require.resolve("animejs/package.json");
  const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as { exports: Record<string, { types?: string }> };
  const sub = "./" + importPath.replace(/^animejs\//, "");
  const typesEntry = pkg.exports[sub]?.types;
  if (!typesEntry) return [];
  const dir = path.join(path.dirname(pkgPath), path.dirname(typesEntry));
  const out: string[] = [];
  for (const name of (await readdir(dir)).sort()) if (name.endsWith(".d.ts")) out.push(path.join(dir, name));
  // Put index.d.ts last: it only re-exports. The other files hold the signatures.
  return out.sort((a, b) => Number(a.endsWith("index.d.ts")) - Number(b.endsWith("index.d.ts")));
}

const MAX_TYPE_CHARS = 3000;

/** Cut one `export type NAME = ...` block out of a .d.ts text, with the JSDoc block above it. */
export function extractTypeBlock(text: string, name: string): string | null {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => new RegExp(`^export (type|interface) ${name}\\b`).test(l));
  if (start < 0) return null;
  let from = start;
  // Take the JSDoc block right above the declaration.
  if (lines[from - 1]?.trim() === "*/") {
    let i = from - 1;
    while (i > 0 && !lines[i]!.trim().startsWith("/**")) i--;
    from = i;
  }
  let end = start;
  const opens = (lines[start]!.match(/\{/g) ?? []).length - (lines[start]!.match(/\}/g) ?? []).length;
  if (opens > 0) while (end < lines.length - 1 && !/^\};?$/.test(lines[end]!.trimEnd()) ) end++;
  const block = lines.slice(from, end + 1).join("\n");
  return block.length > MAX_TYPE_CHARS ? block.slice(0, MAX_TYPE_CHARS) + "\n/* [cut] */" : block;
}

/** The shared types (in dist/modules/types) that the module's .d.ts files import. Gives option names and their comments. */
async function sharedTypes(importPath: string): Promise<string> {
  const files = await typeFiles(importPath);
  const names = new Set<string>();
  for (const f of files) {
    const text = await readFile(f, "utf8");
    for (const m of text.matchAll(/import type \{ (\w+) \} from '\.\.\/types\/index\.js'/g)) names.add(m[1]!);
  }
  if (!files.length || !names.size) return "";
  const typesFile = path.join(path.dirname(files[0]!), "..", "types", "index.d.ts");
  const typesText = await readFile(typesFile, "utf8");
  const blocks: string[] = [];
  for (const n of [...names].sort()) {
    const b = extractTypeBlock(typesText, n);
    if (b) blocks.push(b);
  }
  return blocks.join("\n\n");
}

export const animejsSource: SourceAdapter = {
  id: "animejs",
  async docFiles(entry) {
    return entry.importPath ? typeFiles(entry.importPath) : [];
  },
  async docExtra(entry) {
    return entry.importPath ? sharedTypes(entry.importPath) : "";
  },
  async load(): Promise<Entry[]> {
    const raw = JSON.parse(await readFile(FILE, "utf8")) as {
      package: string;
      version: string;
      entries: Array<Omit<Entry, "source" | "status" | "stack">>;
    };
    return raw.entries.map((e) => ({
      ...e,
      status: "stable",
      stack: ["javascript"],
      source: {
        origin: "https://github.com/juliangarnier/anime",
        license: "MIT",
        via: `npm:${raw.package}@${raw.version}`,
        note: "Not copied. Install the package and import from importPath.",
      },
    }));
  },
};
