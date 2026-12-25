import { describe, expect, it } from "vitest";
import path from "node:path";
import { createCore, ROOT } from "../src/bootstrap.js";
import { loadRoutes } from "../src/core/route.js";
import { loadRouteSets, scoreRoute } from "./routing.js";

describe("routing eval", () => {
  it("labels name real routes and entries, and ids are unique", async () => {
    const core = await createCore();
    const slugs = (core as unknown as { opts: { registry: { bySlug: Map<string, unknown> } } }).opts.registry.bySlug;
    const routes = (await loadRoutes(path.join(ROOT, "src/routing/routes.json"))).routes.map((r) => r.id);
    const briefs = (await loadRouteSets()).flatMap((s) => s.briefs);
    expect(new Set(briefs.map((b) => b.id)).size).toBe(briefs.length);
    for (const b of briefs) {
      expect(b.routes.length, b.id).toBeGreaterThan(0);
      for (const r of b.routes) expect(routes, b.id).toContain(r);
      for (const e of b.entries) expect(slugs.has(e), `${b.id}: ${e}`).toBe(true);
    }
  });

  it("scores a hit, a miss and a brief without a fitting entry", async () => {
    const core = await createCore();
    const brief = "Animate a card entrance";
    const hit = await scoreRoute(core, { id: "t1", brief, routes: ["motion"], entries: ["animejs-animate"] });
    expect(hit).toMatchObject({ routeHit: true, entryHit: true, fallback: false });
    const miss = await scoreRoute(core, { id: "t2", brief, routes: ["review"], entries: ["ui-kit-missing"] });
    expect(miss).toMatchObject({ routeHit: false, entryHit: false });
    const none = await scoreRoute(core, { id: "t3", brief: "zzz", routes: ["build"], entries: [] });
    expect(none).toMatchObject({ routeHit: true, entryHit: null, fallback: true });
  });
});
