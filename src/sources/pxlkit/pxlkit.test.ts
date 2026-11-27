import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCore } from "../../bootstrap.js";
import { pxlkitSource } from "./index.js";

const require = createRequire(import.meta.url);
const dir = path.dirname(path.dirname(require.resolve("@pxlkit/ui-kit")));

describe("pxlkit source", () => {
  it("records the installed version and the MIT licence", async () => {
    const pkg = JSON.parse(await readFile(path.join(dir, "package.json"), "utf8")) as { version: string; license: string };
    const [first] = await pxlkitSource.load();
    expect(first?.source.via).toBe(`npm:@pxlkit/ui-kit@${pkg.version}`);
    expect(pkg.license).toBe("MIT");
  });

  it("lists only components that the package exports, and never the icon packs", async () => {
    const kit = (await import("@pxlkit/ui-kit")) as Record<string, unknown>;
    for (const e of await pxlkitSource.load()) {
      expect(kit[e.exportName!], e.slug).toBeDefined();
      expect(e.importPath).toBe("@pxlkit/ui-kit");
    }
  });

  it("builds a readme with the props and accessibility notes for each entry", async () => {
    for (const e of await pxlkitSource.load()) {
      const text = await pxlkitSource.readme!(e);
      expect(text, e.slug).toContain(`import { ${e.exportName} }`);
      expect(text, e.slug).toContain(`${e.exportName}Props`);
      expect(text, e.slug).toContain("accessibility notes");
      expect(text.length, e.slug).toBeLessThan(10000);
    }
  });

  it("serves the readme through the core, with the Tailwind warning and shared types", async () => {
    const core = await createCore();
    const r = await core.getEntry({ slug: "pxlkit-button", detail: "readme" });
    const text = (r.data as { text: string }).text;
    expect(text).toContain("Needs a Tailwind CSS v4 build step");
    expect(text).toContain("type Tone =");
    expect(text).toContain("loading?: boolean");
  });
});
