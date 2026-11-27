// Copies third-party skill text into skills/vendor/, from the commits pinned in skills/vendor.json.
// Only Markdown and licence files are copied, never scripts. A hash of each file goes into skills/vendor.lock.json.
// Run: node scripts/vendor-skills.mjs   Then read the diff before you commit it.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { skills } = JSON.parse(await readFile(path.join(root, "skills/vendor.json"), "utf8"));
const isLicence = (p) => /(^|\/)(LICENSE|NOTICE)[^/]*$/i.test(p);
const wanted = (p) => p.endsWith(".md") || isLicence(p);
const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
};

const lock = {};
for (const s of skills) {
  const tree = JSON.parse(execFileSync("gh", ["api", `repos/${s.repo}/git/trees/${s.commit}?recursive=1`], { encoding: "utf8", maxBuffer: 1 << 26 }));
  if (tree.truncated) throw new Error(`File list of ${s.repo} is cut off.`);
  // mode 120000 is a symbolic link. Skip it.
  const inDir = tree.tree.filter((f) => f.type === "blob" && f.mode !== "120000" && f.path.startsWith(`${s.dir}/`) && wanted(f.path));
  const files = [...inDir.map((f) => [f.path, f.path.slice(s.dir.length + 1)]), ...s.rootFiles.map((f) => [f, f])];
  const dest = path.join(root, "skills/vendor", s.name);
  await rm(dest, { recursive: true, force: true });
  lock[s.name] = {};
  for (const [from, to] of files) {
    const target = path.resolve(dest, to);
    if (!target.startsWith(dest + path.sep)) throw new Error(`Bad path in ${s.repo}: ${from}`);
    const bytes = await get(`https://raw.githubusercontent.com/${s.repo}/${s.commit}/${from}`);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
    lock[s.name][to] = createHash("sha256").update(bytes).digest("hex");
  }
  console.log(`${s.name}: ${files.length} files from ${s.repo}@${s.commit.slice(0, 10)}`);
}
await writeFile(path.join(root, "skills/vendor.lock.json"), JSON.stringify(lock, null, 2) + "\n");
