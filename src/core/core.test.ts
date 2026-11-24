import { describe, expect, it } from "vitest";
import { createCore } from "../bootstrap.js";
import { fitToBudget, truncateToBudget } from "./budget.js";
import { TokenBucketLimiter } from "./ratelimit.js";
import { RateLimited } from "./service.js";

describe("budget", () => {
  it("drops the lowest items and reports how many", () => {
    const items = Array.from({ length: 20 }, (_, i) => ({ id: i, text: "x".repeat(40) }));
    const r = fitToBudget(items, 50);
    expect(r.items.length).toBeLessThan(20);
    expect(r.dropped).toBe(20 - r.items.length);
    expect(r.items.length).toBeGreaterThan(0);
  });
  it("always keeps the first item", () => {
    expect(fitToBudget([{ a: "y".repeat(4000) }], 10).items).toHaveLength(1);
  });
  it("truncates text and says so", () => {
    const r = truncateToBudget("a".repeat(1000), 10);
    expect(r.truncated).toBe(true);
    expect(r.text.endsWith("[truncated]")).toBe(true);
  });
});

describe("rate limit", () => {
  it("blocks after the bucket is empty and recovers with time", () => {
    let t = 0;
    const l = new TokenBucketLimiter(2, 1, () => t);
    expect(l.take("a")).toBe(0);
    expect(l.take("a")).toBe(0);
    expect(l.take("a")).toBeGreaterThan(0);
    expect(l.take("b")).toBe(0); // other clients have their own bucket
    t = 1000;
    expect(l.take("a")).toBe(0);
  });
});

describe("core over the 2 sources", () => {
  it("finds a glass style for a glass brief", async () => {
    const core = await createCore();
    const r = await core.searchEntries({ query: "frosted glass dashboard", filters: { category: "style" } });
    expect(r.data.cards.map((c) => c.slug)).toContain("aurora-glass");
  });
  it("finds motion entries from Anime.js", async () => {
    const core = await createCore();
    const r = await core.searchEntries({ query: "svg morph line drawing", filters: { source: "animejs" } });
    expect(r.data.cards[0]?.slug).toBe("animejs-svg");
  });
  it("searches both sources at once", async () => {
    const core = await createCore();
    const r = await core.searchEntries({ query: "animation timeline night glass", maxTokens: 4000 });
    const sources = new Set(r.data.cards.map((c) => c.source));
    expect(sources.has("sample")).toBe(true);
    expect(sources.has("animejs")).toBe(true);
  });
  it("costs fewer tokens at card level than at readme level", async () => {
    const core = await createCore();
    const card = await core.getEntry({ slug: "aurora-glass", detail: "card" });
    const readme = await core.getEntry({ slug: "aurora-glass", detail: "readme", maxTokens: 8000 });
    expect(card.tokens).toBeLessThan(readme.tokens);
    expect(card.data.next_detail).toBe("manifest");
  });
  it("hits the cache on the second readme read", async () => {
    const core = await createCore();
    const a = await core.getEntry({ slug: "ui-kit", detail: "readme" });
    const b = await core.getEntry({ slug: "ui-kit", detail: "readme" });
    expect(a.cacheHit).toBe(false);
    expect(b.cacheHit).toBe(true);
  });
  it("cuts a long readme at the budget", async () => {
    const core = await createCore();
    const r = await core.getEntry({ slug: "ui-kit", detail: "readme", maxTokens: 50 });
    expect(r.data.truncated).toBe(true);
    expect(r.tokens).toBeLessThanOrEqual(50);
  });
  it("returns a palette as CSS variables", async () => {
    const core = await createCore();
    const r = await core.getPalette({ slug: "aurora-glass-night" });
    expect(r.data.text).toContain("--bg: #0b0e1a;");
  });
  it("refuses a style slug in get_palette", async () => {
    const core = await createCore();
    await expect(core.getPalette({ slug: "aurora-glass" })).rejects.toThrow(/not a palette/);
  });
  it("serves the real .d.ts API of an Anime.js entry at readme level", async () => {
    const core = await createCore();
    const r = await core.getEntry({ slug: "animejs-svg", detail: "readme", maxTokens: 6000 });
    expect(r.data.text).toContain('Import from "animejs/svg"');
    expect(r.data.text).toMatch(/createDrawable|morphTo|createMotionPath/);
  });
  it("lists the type files and their token sizes at files level", async () => {
    const core = await createCore();
    const r = await core.getEntry({ slug: "animejs-text", detail: "files" });
    expect(r.data.text).toContain(".d.ts");
    expect(r.data.text).toContain("pnpm add animejs@");
  });
  it("logs one usage line per call, including failures and rate limits", async () => {
    const core = await createCore();
    await core.searchEntries({ query: "glass" });
    await expect(core.getEntry({ slug: "nope" })).rejects.toThrow();
    const rep = (await core.usageReport()).data;
    expect(rep.calls).toBe(2);
    expect(rep.errors).toBe(1);
    expect(rep.byTool.search_entries).toBe(1);
  });
  it("rate limits a client that calls too fast", async () => {
    const core = await createCore();
    let limited = 0;
    for (let i = 0; i < 40; i++) {
      try {
        await core.searchEntries({ query: "glass" }, "burst");
      } catch (e) {
        if (e instanceof RateLimited) limited++;
      }
    }
    expect(limited).toBeGreaterThan(0);
  });
});

describe("check_tokens", () => {
  it("accepts a snippet that uses palette variables and palette colors", async () => {
    const core = await createCore();
    const r = await core.checkTokens({ palette: "aurora-glass-night", snippet: ".a { color: var(--text); background: #0B0E1A; border-color: rgba(255,255,255,0.12); }" });
    expect(r.data.ok).toBe(true);
    expect(r.data.checked.colors).toBe(2);
  });
  it("flags an off-palette color and an unknown variable, with line numbers", async () => {
    const core = await createCore();
    const r = await core.checkTokens({ palette: "aurora-glass-night", snippet: ".a { color: #ff00aa; }\n.b { color: var(--brand-pink); }" });
    expect(r.data.ok).toBe(false);
    expect(r.data.violations).toEqual([
      expect.objectContaining({ kind: "color", value: "#ff00aa", line: 1 }),
      expect.objectContaining({ kind: "variable", value: "--brand-pink", line: 2 }),
    ]);
  });
  it("allows a variable that the snippet defines itself", async () => {
    const core = await createCore();
    const r = await core.checkTokens({ palette: "aurora-glass-night", snippet: ":root { --gap: 8px; }\n.a { margin: var(--gap); }" });
    expect(r.data.ok).toBe(true);
  });
  it("rejects a style slug as the palette", async () => {
    const core = await createCore();
    await expect(core.checkTokens({ palette: "aurora-glass", snippet: "a{}" })).rejects.toThrow(/not a palette/);
  });
});

describe("search quality", () => {
  it("ignores short function words, so 'in' does not match everything", async () => {
    const core = await createCore();
    const r = await core.searchEntries({ query: "in", maxTokens: 4000 });
    expect(r.data.total).toBe(0);
  });
  it("finds the Anime.js animate entry for a fade-in entrance (a miss in the first recorded run)", async () => {
    const core = await createCore();
    const r = await core.searchEntries({ query: "gentle fade in rise card entrance", filters: { category: "module" } });
    expect(r.data.cards.slice(0, 3).map((c) => c.slug)).toContain("animejs-animate");
  });
});

describe("import paths", () => {
  it("shows the import path on search cards and entry cards when the slug differs from it", async () => {
    const core = await createCore();
    const s = await core.searchEntries({ query: "animate css svg dom attributes", filters: { source: "animejs" } });
    const card = s.data.cards.find((c) => c.slug === "animejs-animate");
    expect(card?.import).toBe("animejs/animation");
    const e = await core.getEntry({ slug: "animejs-animate", detail: "card" });
    expect(e.data.text).toContain("animejs/animation");
  });
});

describe("shared types for package entries", () => {
  it("adds the option types with their comments to the Anime.js text readme", async () => {
    const core = await createCore();
    const r = await core.getEntry({ slug: "animejs-text", detail: "readme", maxTokens: 8000 });
    expect(r.data.text).toContain("export function scrambleText");
    expect(r.data.text).toContain("export type ScrambleTextParams");
    expect(r.data.text).toContain("named sets");
    expect(r.data.text).toContain("chars?:");
  });
});
