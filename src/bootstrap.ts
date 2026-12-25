import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyGuidance } from "./core/guidance.js";
import { loadRegistry, folderSource } from "./core/registry.js";
import { loadRoutes } from "./core/route.js";
import { loadVendored } from "./core/vendor.js";
import { MagpieCore } from "./core/service.js";
import { UsageLog } from "./core/usage.js";
import { animejsSource } from "./sources/animejs/index.js";
import { pxlkitSource } from "./sources/pxlkit/index.js";
import { rulesSource } from "./sources/rules/index.js";
import { skillsSource } from "./sources/skills/index.js";

/** src/ in a checkout, dist/ in the installed package. The build copies the JSON files, so both hold the same data. */
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.dirname(HERE);
export const VERSION = (JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as { version: string }).version;

/** A checkout logs to its own folder. An installed package must not write into node_modules, so its log stays in memory. */
export function defaultUsageFile(root = ROOT): string | undefined {
  return root.split(path.sep).includes("node_modules") ? undefined : path.join(root, "usage.jsonl");
}

/** Builds the core: 3 sources of design elements, plus design rules and pointers to skills. */
export async function createCore(opts: { usageFile?: string } = {}): Promise<MagpieCore> {
  const sampleRoot = path.join(ROOT, "sample-registry");
  const registry = await loadRegistry([folderSource("sample", sampleRoot), animejsSource, pxlkitSource, rulesSource, skillsSource], { sample: sampleRoot });
  await applyGuidance(registry, path.join(HERE, "metadata/usage.json"));
  return new MagpieCore({
    registry,
    usage: new UsageLog(opts.usageFile),
    vendored: await loadVendored(ROOT),
    routes: await loadRoutes(path.join(HERE, "routing/routes.json")),
  });
}
