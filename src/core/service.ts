import { SKILL_CAUTION } from "../sources/skills/index.js";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fitToBudget, truncateToBudget } from "./budget.js";
import { FileCache } from "./files.js";
import { TokenBucketLimiter } from "./ratelimit.js";
import { type Registry } from "./registry.js";
import { Index, type Filters } from "./search.js";
import { checkTokens } from "./tokencheck.js";
import { estimateTokens } from "./tokens.js";
import type { Detail, Entry } from "./types.js";
import { UsageLog } from "./usage.js";

export class RateLimited extends Error {
  constructor(public retryAfterMs: number) {
    super(`Rate limit reached. Retry in ${retryAfterMs} ms.`);
  }
}

export interface CoreOptions {
  registry: Registry;
  limiter?: TokenBucketLimiter;
  usage?: UsageLog;
  files?: FileCache;
}

export interface Result<T> {
  data: T;
  tokens: number;
  cacheHit: boolean;
}

/** All logic lives here. The MCP server and any future HTTP API only call these methods. */
export class MagpieCore {
  readonly usage: UsageLog;
  private index: Index;
  private files: FileCache;
  private limiter: TokenBucketLimiter;

  constructor(private opts: CoreOptions) {
    this.index = new Index(opts.registry.entries);
    this.usage = opts.usage ?? new UsageLog();
    this.files = opts.files ?? new FileCache();
    this.limiter = opts.limiter ?? new TokenBucketLimiter(30, 5);
  }

  /** Wraps every call: rate limit, timing, usage line. */
  private async run<T>(tool: string, client: string, fn: () => Promise<Result<T>>): Promise<Result<T>> {
    const t0 = performance.now();
    const rec = (ok: boolean, tokensOut: number, cacheHit: boolean, error?: string) =>
      this.usage.write({ ts: new Date().toISOString(), tool, client, ok, latencyMs: Math.round((performance.now() - t0) * 100) / 100, tokensOut, cacheHit, ...(error ? { error } : {}) });
    const wait = this.limiter.take(client);
    if (wait > 0) {
      await rec(false, 0, false, "rate_limited");
      throw new RateLimited(wait);
    }
    try {
      const r = await fn();
      await rec(true, r.tokens, r.cacheHit);
      return r;
    } catch (e) {
      await rec(false, 0, false, (e as Error).message);
      throw e;
    }
  }

  searchEntries(args: { query: string; filters?: Filters; maxTokens?: number }, client = "local") {
    return this.run("search_entries", client, async () => {
      const all = this.index.search(args.query, args.filters);
      const fit = fitToBudget(all, args.maxTokens ?? 400);
      const data = { cards: fit.items, total: all.length, dropped: fit.dropped, hint: fit.dropped ? "Raise max_tokens or add filters to see the rest." : undefined };
      return { data, tokens: estimateTokens(JSON.stringify(data)), cacheHit: false };
    });
  }

  getEntry(args: { slug: string; detail?: Detail; maxTokens?: number }, client = "local") {
    return this.run("get_entry", client, async () => {
      const e = this.opts.registry.bySlug.get(args.slug);
      if (!e) throw new Error(`Unknown slug "${args.slug}". Use search_entries first.`);
      const detail = args.detail ?? "card";
      const budget = args.maxTokens ?? 2500;
      const next: Record<Detail, Detail | undefined> = { card: "manifest", manifest: "readme", readme: "files", files: undefined };
      let body: unknown;
      let cacheHit = false;
      if (detail === "card") {
        body = {
          slug: e.slug, name: e.name, category: e.category, ...(e.type ? { type: e.type } : {}), summary: e.description.slice(0, 200),
          use_when: e.useWhen, avoid_when: e.avoidWhen, ...(e.pairsWith?.length ? { pairs_with: e.pairsWith } : {}),
          source: e.source.origin, license: e.source.license ?? "not set", ...(e.importPath ? { import: e.importPath } : {}),
          ...(e.category === "skill" ? { caution: SKILL_CAUTION } : {}),
        };
      } else if (detail === "manifest") {
        const { colors: _c, ...rest } = e;
        body = rest;
      } else if (detail === "readme") {
        const root = this.opts.registry.roots.get(e.sourceId ?? "");
        const docs = (await this.opts.registry.adapters.get(e.sourceId ?? "")?.docFiles?.(e)) ?? [];
        const own = await this.opts.registry.adapters.get(e.sourceId ?? "")?.readme?.(e);
        if (own) body = own;
        else if (docs.length) {
          const parts: string[] = [`// Real API from the installed package. Import from "${e.importPath}".`];
          for (const f of docs) {
            const r = await this.files.read(f);
            cacheHit = cacheHit || r.hit;
            parts.push(`// --- ${path.basename(f)}\n${r.text}`);
          }
          const extra = (await this.opts.registry.adapters.get(e.sourceId ?? "")?.docExtra?.(e)) ?? "";
          if (extra) parts.push(`// --- shared types that the files above use (with their comments)\n${extra}`);
          body = parts.join("\n");
        } else if (!root || !e.path) body = { note: e.importPath ? `No docs found. Install the package and import "${e.importPath}". See ${e.source.origin}.` : "No README for this entry." };
        else {
          const dir = path.join(root, e.path);
          const isDir = (await stat(dir)).isDirectory();
          if (!isDir) body = { note: "Palette entries have no README. Use get_palette." };
          else {
            const r = await this.files.read(path.join(dir, "README.md"));
            cacheHit = r.hit;
            body = r.text;
          }
        }
      } else {
        const root = this.opts.registry.roots.get(e.sourceId ?? "");
        const docs = (await this.opts.registry.adapters.get(e.sourceId ?? "")?.docFiles?.(e)) ?? [];
        if (docs.length) {
          const list = [];
          for (const f of docs) { const s = await stat(f); list.push({ file: path.basename(f), bytes: s.size, tokens: Math.ceil(s.size / 4) }); }
          body = { files: list, install: e.source.via ? `pnpm add ${e.source.via.replace(/^npm:/, "")}` : undefined };
        } else if (!root || !e.path || !(await stat(path.join(root, e.path))).isDirectory()) body = { files: [], install: e.importPath ? `pnpm add ${e.source.via?.replace(/^npm:/, "") ?? ""}` : undefined };
        else body = { files: await listFiles(path.join(root, e.path)) };
      }
      const text = typeof body === "string" ? body : JSON.stringify(body, null, 1);
      const cut = truncateToBudget(text, budget);
      return { data: { slug: e.slug, detail, text: cut.text, truncated: cut.truncated, next_detail: next[detail] }, tokens: cut.tokens, cacheHit };
    });
  }

  getPalette(args: { slug: string; format?: "css" | "json" }, client = "local") {
    return this.run("get_palette", client, async () => {
      const e = this.opts.registry.bySlug.get(args.slug);
      if (!e || e.category !== "palette" || !e.colors) throw new Error(`"${args.slug}" is not a palette. Search with filters.category = "palette".`);
      const text = args.format === "json" ? JSON.stringify(e.colors) : `:root {\n${Object.entries(e.colors).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}`;
      return { data: { slug: e.slug, mode: e.mode, format: args.format ?? "css", text }, tokens: estimateTokens(text), cacheHit: false };
    });
  }

  /** Checks a CSS or HTML snippet against a palette. Used as a guard before an agent hands back a design. */
  checkTokens(args: { snippet: string; palette: string }, client = "local") {
    return this.run("check_tokens", client, async () => {
      const e = this.opts.registry.bySlug.get(args.palette);
      if (!e || e.category !== "palette" || !e.colors) throw new Error(`"${args.palette}" is not a palette.`);
      const r = checkTokens(args.snippet, e.colors);
      const data = { palette: e.slug, ok: r.violations.length === 0, violations: r.violations.slice(0, 20), more: Math.max(0, r.violations.length - 20), checked: r.checked };
      return { data, tokens: estimateTokens(JSON.stringify(data)), cacheHit: false };
    });
  }

  usageReport(client = "local") {
    return this.run("usage_report", client, async () => {
      const data = { ...this.usage.report(), estimate: "tokens are bytes / 4" };
      return { data, tokens: estimateTokens(JSON.stringify(data)), cacheHit: false };
    });
  }
}

async function listFiles(dir: string, base = dir): Promise<Array<{ file: string; bytes: number; tokens: number }>> {
  const out: Array<{ file: string; bytes: number; tokens: number }> = [];
  for (const name of await readdir(dir)) {
    const p = path.join(dir, name);
    const s = await stat(p);
    if (s.isDirectory()) out.push(...(await listFiles(p, base)));
    else out.push({ file: path.relative(base, p), bytes: s.size, tokens: Math.ceil(s.size / 4) });
  }
  return out;
}

export type { Entry };
