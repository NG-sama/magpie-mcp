import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "./bootstrap.js";

describe("MCP server over stdio", () => {
  it("lists 5 tools and answers a search", async () => {
    const usage = path.join(mkdtempSync(path.join(tmpdir(), "magpie-")), "usage.jsonl");
    const transport = new StdioClientTransport({
      command: path.join(ROOT, "node_modules/.bin/tsx"),
      args: ["src/index.ts"],
      cwd: ROOT,
      env: { ...process.env, MAGPIE_USAGE_FILE: usage } as Record<string, string>,
    });
    const client = new Client({ name: "test", version: "0" });
    await client.connect(transport);
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    expect(tools).toEqual(["check_tokens", "get_entry", "get_palette", "read_skill", "route_brief", "search_entries", "usage_report"]);
    const res = (await client.callTool({ name: "search_entries", arguments: { query: "pixel retro" } })) as { content: Array<{ text: string }> };
    const body = JSON.parse(res.content[0]!.text);
    expect(body.cards[0].slug).toMatch(/pixel-retro/);
    expect(body._tokens_est).toBeGreaterThan(0);
    await client.close();
  }, 30000);
});
