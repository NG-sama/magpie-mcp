import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCore, ROOT } from "./bootstrap.js";
import { loadRoutes, matchRoutes } from "./core/route.js";
import { findSection, loadVendored, readSkillFile, sections } from "./core/vendor.js";

const vendored = await loadVendored(ROOT);
const routes = await loadRoutes(path.join(ROOT, "src/routing/routes.json"));
const core = await createCore();

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    expect(d.isSymbolicLink(), p).toBe(false);
    if (d.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

describe("copied skills", () => {
  it("holds exactly the locked files, unchanged, and no scripts", async () => {
    const lock = JSON.parse(await readFile(path.join(ROOT, "skills/vendor.lock.json"), "utf8")) as Record<string, Record<string, string>>;
    const expected = Object.entries(lock).flatMap(([name, files]) => Object.keys(files).map((f) => `${name}/${f}`));
    const base = path.join(ROOT, "skills/vendor");
    const actual = (await walk(base)).map((p) => path.relative(base, p));
    expect(actual.sort()).toEqual(expected.sort());
    for (const rel of actual) {
      expect(rel, rel).toMatch(/\.md$|(^|\/)(LICENSE|NOTICE)[^/]*$/i);
      const [name, ...rest] = rel.split("/");
      const hash = createHash("sha256").update(await readFile(path.join(base, rel))).digest("hex");
      expect(hash, rel).toBe(lock[name!]![rest.join("/")]);
    }
  });

  it("keeps a licence file next to every copy, and names each skill in the notices", async () => {
    const notices = await readFile(path.join(ROOT, "THIRD_PARTY_NOTICES.md"), "utf8");
    for (const s of vendored.values()) {
      expect((await readdir(s.dir)).some((f) => /^license/i.test(f)), s.slug).toBe(true);
      expect(notices, s.slug).toContain(s.repo);
      expect(notices, s.slug).toContain(s.commit.slice(0, 10));
    }
  });

  it("refuses a path that is not in the lock file", async () => {
    const s = vendored.get("skill-impeccable")!;
    for (const bad of ["../../../package.json", "/etc/hostname", "LICENSE", "reference/../../vendor.json"]) {
      await expect(readSkillFile(s, bad), bad).rejects.toThrow("is not a file");
    }
  });

  it("splits at headings and ignores headings inside code fences", () => {
    const md = "---\nname: x\n---\n# A\ntext\n````md\n```\n# not a heading\n```\n````\n## B\nmore\n# C\n";
    expect(sections(md).map((s) => s.title)).toEqual(["A", "B", "C"]);
    expect(findSection(md, "a")!.text).toContain("## B");
    expect(findSection(md, "a")!.text).not.toContain("# C");
  });

  it("gives an outline for a long file, then 1 section", async () => {
    const first = await core.readSkill({ slug: "skill-emil-design-eng" });
    expect(first.data.text).toContain("outline");
    const second = await core.readSkill({ slug: "skill-emil-design-eng", section: "4. How fast should it be?" });
    expect(second.data.text).toContain("How fast");
    expect(second.data.caution).toContain("not fully reviewed");
    expect(second.tokens).toBeLessThan(first.tokens + 2000);
  });
});

describe("routing", () => {
  it("names only files and sections that exist", async () => {
    for (const route of routes.routes) {
      for (const r of route.reads) {
        const text = await readSkillFile(vendored.get(r.slug)!, r.file);
        if (r.section) expect(findSection(text, r.section)?.title, `${route.id} ${r.slug} ${r.section}`).toBe(r.section);
      }
    }
  });

  it("matches whole words and falls back to the build route", () => {
    expect(matchRoutes(routes, "please audit the contrast").map((m) => m.route.id).sort()).toEqual(["accessibility", "review"]);
    // "pressure" must not match "press".
    expect(matchRoutes(routes, "blood pressure").map((m) => m.route.id)).toEqual(["build"]);
  });

  it("does not let a word such as page pull in the build route", () => {
    expect(matchRoutes(routes, "Review my settings page for accessibility").map((m) => m.route.id).sort()).toEqual(["accessibility", "review"]);
  });

  it("returns elements, rules and skill reads for a motion brief, inside its budget", async () => {
    const r = await core.routeBrief({ brief: "animate a logo that draws itself on a dark glass welcome screen", maxTokens: 900 });
    expect(r.data.routes[0]!.id).toBe("motion");
    expect(r.data.read_skill.map((x) => x.slug)).toContain("skill-emil-design-eng");
    expect(r.data.rules.length).toBeGreaterThan(0);
    expect(r.data.elements.modules.map((m) => m.slug)).toContain("animejs-svg");
    expect(r.tokens).toBeLessThanOrEqual(900);
  });
});
