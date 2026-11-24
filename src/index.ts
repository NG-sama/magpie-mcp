import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import path from "node:path";
import { createCore, ROOT } from "./bootstrap.js";
import { createServer } from "./server.js";

// stdout carries the MCP messages. Log to stderr only.
const core = await createCore({ usageFile: process.env.MAGPIE_USAGE_FILE ?? path.join(ROOT, "usage.jsonl") });
await createServer(core).connect(new StdioServerTransport());
console.error("magpie-mcp: ready (stdio)");
