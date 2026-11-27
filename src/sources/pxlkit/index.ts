import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Entry, SourceAdapter } from "../../core/types.js";

/**
 * The pxlkit UI kit is not copied into this repo. It is a dependency.
 * This adapter describes some of its React components as registry entries.
 * It offers components only. It never returns icon or artwork data, because the
 * icon packs have their own asset licence.
 * Credit: Pxlkit by Joangel De La Rosa and contributors, MIT (code). https://github.com/joangeldelarosa/pxlkit
 */
const FILE = fileURLToPath(new URL("./entries.json", import.meta.url));

const require = createRequire(import.meta.url);

/** The package does not export package.json, so find the folder from its main file (dist/index.cjs). */
function packageDir(): string {
  return path.dirname(path.dirname(require.resolve("@pxlkit/ui-kit")));
}

/** ui-kit-core is a dependency of ui-kit. It holds the shared types such as Tone and Size. */
function coreTypesFile(): string {
  const fromKit = createRequire(path.join(packageDir(), "package.json"));
  return path.join(path.dirname(fromKit.resolve("@pxlkit/ui-kit-core")), "index.d.ts");
}

/** Cut one `interface NAME` or `type NAME` block, with its JSDoc, out of a bundled .d.ts text. */
export function extractDeclaration(text: string, name: string): string | null {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => new RegExp(`^(export )?(declare )?(interface|type) ${name}\\b`).test(l));
  if (start < 0) return null;
  let from = start;
  if (lines[from - 1]?.trim() === "*/") {
    let i = from - 1;
    while (i > 0 && !lines[i]!.trim().startsWith("/**")) i--;
    from = i;
  }
  let depth = 0;
  let end = start;
  for (; end < lines.length; end++) {
    // Skip comment lines: their brackets, for example {@link X}, are not code.
    if (/^\s*(\/\*\*|\*|\/\/)/.test(lines[end]!)) continue;
    depth += (lines[end]!.match(/[{(]/g) ?? []).length - (lines[end]!.match(/[})]/g) ?? []).length;
    if (depth <= 0 && /[;}]$/.test(lines[end]!.trimEnd())) break;
  }
  return lines.slice(from, end + 1).join("\n");
}

/** Cut the `a11y: { ... }` object out of a component manifest file. */
export function extractA11y(manifest: string): string | null {
  const start = manifest.search(/^\s*a11y:\s*\{/m);
  if (start < 0) return null;
  let depth = 0;
  for (let i = manifest.indexOf("{", start); i < manifest.length; i++) {
    if (manifest[i] === "{") depth++;
    else if (manifest[i] === "}" && --depth === 0) return manifest.slice(start, i + 1).trim();
  }
  return null;
}

async function findManifest(exportName: string): Promise<string | null> {
  const src = path.join(packageDir(), "src");
  for (const d of await readdir(src, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const file = path.join(src, d.name, `${exportName}.manifest.ts`);
    try {
      return await readFile(file, "utf8");
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  }
  return null;
}

async function readme(entry: Entry): Promise<string> {
  const name = entry.exportName!;
  const types = await readFile(path.join(packageDir(), "dist", "index.d.ts"), "utf8");
  const props = extractDeclaration(types, `${name}Props`);
  const parts = [
    `// From the installed package. React 18 or 19. Needs a Tailwind CSS v4 build step: it does not run in a plain HTML page.`,
    `import { ${name} } from "${entry.importPath}";`,
    `// In the stylesheet that Tailwind processes: @import "${entry.importPath}/styles.css";`,
    props ? `// --- props\n${props}` : `// No ${name}Props type found. Read dist/index.d.ts in the package.`,
  ];
  if (props) {
    const core = await readFile(coreTypesFile(), "utf8");
    const code = props.replace(/\/\*[\s\S]*?\*\//g, "");
    const shared = ["Tone", "Size", "Variant", "Surface"]
      .filter((t) => new RegExp(`\\b${t}\\b`).test(code))
      .map((t) => extractDeclaration(core, t)?.split("\n").pop())
      .filter(Boolean);
    if (shared.length) parts.push(`// --- shared types\n${shared.join("\n")}`);
  }
  const manifest = await findManifest(name);
  const a11y = manifest ? extractA11y(manifest) : null;
  if (a11y) parts.push(`// --- accessibility notes from the component's manifest\n${a11y}`);
  return parts.join("\n");
}

export const pxlkitSource: SourceAdapter = {
  id: "pxlkit",
  readme,
  async load(): Promise<Entry[]> {
    const raw = JSON.parse(await readFile(FILE, "utf8")) as {
      package: string;
      version: string;
      entries: Array<Omit<Entry, "source" | "status" | "stack">>;
    };
    return raw.entries.map((e) => ({
      ...e,
      status: "stable",
      stack: ["react", "tailwindcss-v4"],
      source: {
        origin: "https://github.com/joangeldelarosa/pxlkit",
        license: "MIT",
        via: `npm:${raw.package}@${raw.version}`,
        note: "Components only. Not copied. Icons have a separate asset licence and are not served here.",
      },
    }));
  },
};
