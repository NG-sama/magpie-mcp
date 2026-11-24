import { appendFile } from "node:fs/promises";

export interface UsageRecord {
  ts: string;
  tool: string;
  client: string;
  ok: boolean;
  latencyMs: number;
  tokensOut: number;
  cacheHit: boolean;
  error?: string;
}

/** Writes 1 JSON line per call. Keeps the records in memory for usage_report. */
export class UsageLog {
  readonly records: UsageRecord[] = [];
  constructor(private file?: string) {}

  async write(r: UsageRecord): Promise<void> {
    this.records.push(r);
    if (this.file) await appendFile(this.file, JSON.stringify(r) + "\n");
  }

  report(): { calls: number; errors: number; tokensOut: number; cacheHitRate: number; p50Ms: number; p95Ms: number; byTool: Record<string, number> } {
    const n = this.records.length;
    const sorted = this.records.map((r) => r.latencyMs).sort((a, b) => a - b);
    const pick = (q: number) => (n ? sorted[Math.min(n - 1, Math.floor(q * n))] ?? 0 : 0);
    const byTool: Record<string, number> = {};
    for (const r of this.records) byTool[r.tool] = (byTool[r.tool] ?? 0) + 1;
    return {
      calls: n,
      errors: this.records.filter((r) => !r.ok).length,
      tokensOut: this.records.reduce((s, r) => s + r.tokensOut, 0),
      cacheHitRate: n ? this.records.filter((r) => r.cacheHit).length / n : 0,
      p50Ms: pick(0.5),
      p95Ms: pick(0.95),
      byTool,
    };
  }
}
