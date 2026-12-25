// Packs the package, installs the tarball with npm in an empty folder, and starts the bin from another folder.
// This finds what a test in the checkout cannot: a file missing from "files", or a path that needs the repo.
// It needs the network for the dependencies, so it is not part of `pnpm test`. Run `pnpm test:package`.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const tmp = mkdtempSync(path.join(tmpdir(), "magpie-pack-"));
const app = path.join(tmp, "app");
const elsewhere = path.join(tmp, "elsewhere");

try {
  mkdirSync(app);
  mkdirSync(elsewhere);
  const tarball = path.join(tmp, "magpie.tgz");
  execFileSync("pnpm", ["pack", "--out", tarball], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });

  const files = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" }).trim().split("\n");
  const stray = files.filter((f) => !/^package\/(dist|sample-registry|skills)\/|^package\/(package\.json|README\.md|LICENSE|THIRD_PARTY_NOTICES\.md)$/.test(f) || /\.test\./.test(f));
  assert.deepEqual(stray, [], "files that should not ship");
  assert.ok(files.includes("package/THIRD_PARTY_NOTICES.md"), "the notices must ship with the copied skills");

  writeFileSync(path.join(app, "package.json"), '{ "private": true }');
  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error", tarball], { cwd: app, stdio: ["ignore", "ignore", "inherit"] });
  const installed = path.join(app, "node_modules", pkg.name);

  const { MAGPIE_USAGE_FILE: _, ...env } = process.env;
  const client = new Client({ name: "test-package", version: "0" });
  await client.connect(new StdioClientTransport({ command: path.join(app, "node_modules/.bin/magpie-mcp"), cwd: elsewhere, env }));
  try {
    assert.equal(client.getServerVersion()?.version, pkg.version);
    const { tools } = await client.listTools();
    assert.equal(tools.length, 7);

    const call = async (name, args) => {
      const res = await client.callTool({ name, arguments: args });
      assert.ok(!res.isError, `${name}: ${res.content[0].text}`);
      return res.content[0].text;
    };
    // Each call reads a different part of the package or one of its dependencies.
    assert.match(await call("search_entries", { query: "pixel retro" }), /pixel-retro/);
    assert.match(await call("get_entry", { slug: "pixel-retro", detail: "readme" }), /pixel/i);
    assert.match(await call("get_entry", { slug: "animejs-svg", detail: "readme" }), /createDrawable/);
    assert.match(await call("get_entry", { slug: "pxlkit-button", detail: "readme" }), /Props/);
    assert.match(await call("read_skill", { slug: "skill-frontend-design" }), /section/);
  } finally {
    await client.close();
  }
  assert.ok(!existsSync(path.join(installed, "usage.jsonl")), "the server must not write into node_modules");

  const packed = statSync(tarball).size;
  const unpacked = Number(execFileSync("tar", ["-tzvf", tarball], { encoding: "utf8" }).trim().split("\n").reduce((n, l) => n + Number(l.trim().split(/\s+/)[2]), 0));
  console.log(`PASS ${pkg.name}@${pkg.version}: ${files.length} files, ${(packed / 1000).toFixed(0)} kB packed, ${(unpacked / 1000).toFixed(0)} kB unpacked`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
