import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { animejsSource } from "./index.js";

const require = createRequire(import.meta.url);
const pkg = require("animejs/package.json") as { version: string; license: string; exports: Record<string, unknown> };

describe("animejs source", () => {
  it("lists entries whose import paths exist in the installed package", async () => {
    const entries = await animejsSource.load();
    expect(entries.length).toBeGreaterThan(0);
    for (const e of entries) {
      const sub = "./" + (e.importPath ?? "").replace(/^animejs\//, "");
      expect(Object.keys(pkg.exports), e.slug).toContain(sub);
    }
  });

  it("records the installed version and the MIT licence", async () => {
    const [first] = await animejsSource.load();
    expect(first?.source.via).toBe(`npm:animejs@${pkg.version}`);
    expect(pkg.license).toBe("MIT");
  });

  it("uses unique slugs", async () => {
    const slugs = (await animejsSource.load()).map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
