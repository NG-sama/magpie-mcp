import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { defaultUsageFile, ROOT } from "./bootstrap.js";

const read = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));
const pkg = read("package.json");
const server = read("server.json");

describe("package.json and server.json", () => {
  it("name the same server, package and version", () => {
    expect(server.name).toBe(pkg.mcpName);
    expect(server.version).toBe(pkg.version);
    expect(server.packages).toHaveLength(1);
    expect(server.packages[0]).toMatchObject({ registryType: "npm", identifier: pkg.name, version: pkg.version });
  });

  it("keep the registry's limits", () => {
    // GitHub login grants io.github.<user>/ only. The registry rejects descriptions over 100 characters.
    expect(server.name).toMatch(/^io\.github\.NG-sama\/[a-zA-Z0-9._-]+$/);
    expect(server.description.length).toBeLessThanOrEqual(100);
    expect(server.repository.url).toBe(pkg.repository.url.replace(/^git\+|\.git$/g, ""));
  });
});

describe("defaultUsageFile", () => {
  it("logs to a file in a checkout, and to memory only when installed", () => {
    expect(defaultUsageFile(path.join("/work", "magpie-mcp"))).toBe(path.join("/work", "magpie-mcp", "usage.jsonl"));
    expect(defaultUsageFile(path.join("/app", "node_modules", "@ng-sama", "magpie-mcp"))).toBeUndefined();
  });
});
