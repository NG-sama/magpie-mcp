// Turns a raw `claude -p --output-format stream-json` recording into a small, safe trace.
// The trace keeps tool calls, tool results, the final answer and the run totals.
// It drops session ids, paths, hooks, memory and account data.
// Run: node demo/extract-trace.mjs run-01
import { readFileSync, writeFileSync } from "node:fs";

const name = process.argv[2];
if (!name) throw new Error("Usage: node demo/extract-trace.mjs run-01");
const events = readFileSync(`demo/recordings/${name}.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const usage = readFileSync(`demo/recordings/usage-${name.replace("run-", "run")}.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

const steps = [];
const blockedAttempts = [];
let finalText = "";
let result = {};
for (const e of events) {
  if (e.type === "assistant") {
    for (const c of e.message.content) {
      if (c.type === "tool_use") {
        // Keep only calls to this server. Count the other tool names the agent tried (they were disabled).
        if (c.name.startsWith("mcp__magpie__")) steps.push({ tool: c.name.replace("mcp__magpie__", ""), input: c.input, id: c.id });
        else blockedAttempts.push(c.name);
      }
      if (c.type === "text") finalText = c.text;
    }
  } else if (e.type === "user") {
    for (const c of e.message.content ?? []) {
      if (c?.type !== "tool_result") continue;
      const step = steps.find((s) => s.id === c.tool_use_id);
      const text = typeof c.content === "string" ? c.content : c.content.map((x) => x.text ?? "").join("");
      if (step) step.result = text;
    }
  } else if (e.type === "result") {
    result = { turns: e.num_turns, durationMs: e.duration_ms, costUsd: e.total_cost_usd, isError: e.is_error };
  }
}
steps.forEach((s, i) => {
  delete s.id;
  const u = usage[i];
  if (u) Object.assign(s, { latencyMs: u.latencyMs, tokensOut: u.tokensOut });
});
const out = { run: name, note: "Recorded with claude -p against this server. Token counts are bytes / 4 estimates. Cost is the run's own total_cost_usd.", result, toolCalls: steps.length, blockedAttempts, serverTokensOut: usage.reduce((s, u) => s + u.tokensOut, 0), steps, finalText };
writeFileSync(`demo/traces/${name}.json`, JSON.stringify(out, null, 2));
console.log(name, "->", `demo/traces/${name}.json`, `${steps.length} calls, ${out.serverTokensOut} tokens out`);
