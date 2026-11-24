import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadRegistry, folderSource } from "./core/registry.js";
import { MagpieCore } from "./core/service.js";
import { UsageLog } from "./core/usage.js";
import { animejsSource } from "./sources/animejs/index.js";

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** Builds the core with the 2 sources: the sample registry and Anime.js. */
export async function createCore(opts: { usageFile?: string } = {}): Promise<MagpieCore> {
  const sampleRoot = path.join(ROOT, "sample-registry");
  const registry = await loadRegistry([folderSource("sample", sampleRoot), animejsSource], { sample: sampleRoot });
  return new MagpieCore({ registry, usage: new UsageLog(opts.usageFile) });
}
