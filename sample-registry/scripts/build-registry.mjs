// Regenerates registry.json by walking styles/, modules/, palettes/ and
// collecting every manifest. Run after adding or editing any entry:
//
//   node scripts/build-registry.mjs
//
// styles/ and modules/ hold one folder per entry, each with a manifest.json.
// palettes/ holds one manifest-shaped .json file per entry (no folder/demo).
//
// For automatic rebuilds while adding entries, use `npm run serve` instead —
// it runs a watcher alongside the dev server (see scripts/dev.mjs).

import { buildRegistry } from "./registry-lib.mjs";

const registry = await buildRegistry();
const { styles, modules, palettes } = registry.counts;
console.log(`registry.json ${registry.unchanged ? "unchanged" : "written"}: ${registry.count} entries (${styles} styles, ${modules} modules, ${palettes} palettes)`);
