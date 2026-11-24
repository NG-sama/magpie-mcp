// Shared logic for collecting every manifest under styles/, modules/, palettes/
// into a single registry object. Used by both build-registry.mjs (one-shot CLI)
// and dev.mjs (serve + live-rebuild on change).

import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function collectFolderEntries(dirName) {
  const dir = path.join(ROOT, dirName);
  let slugs;
  try {
    slugs = await readdir(dir);
  } catch {
    return [];
  }
  const entries = [];
  for (const slug of slugs) {
    const manifestPath = path.join(dir, slug, "manifest.json");
    try {
      if (!(await stat(manifestPath)).isFile()) continue;
    } catch {
      continue;
    }
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    entries.push({ ...manifest, path: `${dirName}/${slug}` });
  }
  return entries;
}

async function collectPaletteEntries() {
  const dir = path.join(ROOT, "palettes");
  let files;
  try {
    files = await readdir(dir);
  } catch {
    return [];
  }
  const entries = [];
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    const manifest = JSON.parse(await readFile(path.join(dir, file), "utf8"));
    entries.push({ ...manifest, path: `palettes/${file}` });
  }
  return entries;
}

/** Walks styles/, modules/, palettes/ and returns the aggregated registry object (not written to disk). */
export async function collectRegistry() {
  const [styles, modules, palettes] = await Promise.all([
    collectFolderEntries("styles"),
    collectFolderEntries("modules"),
    collectPaletteEntries(),
  ]);

  const entries = [...styles, ...modules, ...palettes].sort((a, b) =>
    a.category === b.category ? a.slug.localeCompare(b.slug) : a.category.localeCompare(b.category)
  );

  return {
    generatedAt: new Date().toISOString(),
    count: entries.length,
    entries,
    counts: { styles: styles.length, modules: modules.length, palettes: palettes.length },
  };
}

/**
 * Builds the registry and writes it to registry.json. Returns the registry object.
 * If no entry changed, the file and its generatedAt stay as they are. This keeps
 * `git status` clean while the `npm run serve` watcher runs.
 */
export async function buildRegistry() {
  const registry = await collectRegistry();
  const file = path.join(ROOT, "registry.json");
  try {
    const old = JSON.parse(await readFile(file, "utf8"));
    if (JSON.stringify(old.entries) === JSON.stringify(registry.entries)) {
      registry.generatedAt = old.generatedAt;
      registry.unchanged = true;
      return registry;
    }
  } catch {
    // No file yet, or it is not valid JSON: write a new one.
  }
  await writeFile(file, JSON.stringify(registry, null, 2) + "\n");
  return registry;
}
