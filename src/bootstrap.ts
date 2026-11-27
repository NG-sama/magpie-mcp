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

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** Builds the core: 3 sources of design elements, plus design rules and pointers to skills. */
export async function createCore(opts: { usageFile?: string } = {}): Promise<MagpieCore> {
  const sampleRoot = path.join(ROOT, "sample-registry");
  const registry = await loadRegistry([folderSource("sample", sampleRoot), animejsSource, pxlkitSource, rulesSource, skillsSource], { sample: sampleRoot });
  await applyGuidance(registry, path.join(ROOT, "src/metadata/usage.json"));
  return new MagpieCore({
    registry,
    usage: new UsageLog(opts.usageFile),
    vendored: await loadVendored(ROOT),
    routes: await loadRoutes(path.join(ROOT, "src/routing/routes.json")),
  });
}
