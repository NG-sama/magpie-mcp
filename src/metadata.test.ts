import { describe, expect, it } from "vitest";
import { createCore } from "./bootstrap.js";
import type { Entry } from "./core/types.js";
import { SKILL_CAUTION } from "./sources/skills/index.js";

const core = await createCore();
const entries = (core as unknown as { opts: { registry: { entries: Entry[] } } }).opts.registry.entries;

describe("usage metadata", () => {
  it("tells an agent when to use and when to avoid every entry", () => {
    for (const e of entries) {
      expect(e.useWhen, e.slug).toBeTruthy();
      expect(e.avoidWhen, e.slug).toBeTruthy();
    }
  });

  it("shows the guidance on the entry card", async () => {
    const r = await core.getEntry({ slug: "pxlkit-toast", detail: "card" });
    const card = JSON.parse(r.data.text);
    expect(card).toMatchObject({ type: "react-component", pairs_with: ["pxlkit-button"] });
    expect(card.use_when).toContain("finished action");
    expect(card.avoid_when).toContain("must not miss");
  });
});

describe("rules and skills", () => {
  it("leaves rules and skills out of a search with no category", async () => {
    const r = await core.searchEntries({ query: "button press animation skill rule", maxTokens: 4000 });
    expect(r.data.cards.length).toBeGreaterThan(0);
    for (const c of r.data.cards) expect(["rule", "skill"], c.slug).not.toContain(c.category);
  });

  it("finds a rule by what it is for", async () => {
    const r = await core.searchEntries({ query: "numbers in a balance table", filters: { category: "rule" } });
    expect(r.data.cards[0]?.slug).toBe("rule-tabular-numbers");
  });

  it("puts the caution on a skill card and in its readme", async () => {
    for (const detail of ["card", "readme"] as const) {
      const r = await core.getEntry({ slug: "skill-taste", detail });
      expect(r.data.text, detail).toContain(SKILL_CAUTION);
    }
    const copied = await core.getEntry({ slug: "skill-impeccable", detail: "card" });
    expect(copied.data.text).toContain('"read_with": "read_skill"');
    expect(copied.data.text).toContain("not fully reviewed");
  });

  it("records a repo and a licence for every skill", () => {
    for (const e of entries.filter((x) => x.category === "skill")) {
      expect(e.source.origin, e.slug).toMatch(/^https:\/\/github\.com\//);
      expect(e.source.license, e.slug).toBeTruthy();
    }
  });
});
