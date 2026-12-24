#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createCore, defaultUsageFile } from "./bootstrap.js";
import { createServer } from "./server.js";

// stdout carries the MCP messages. Log to stderr only.
const core = await createCore({ usageFile: process.env.MAGPIE_USAGE_FILE ?? defaultUsageFile() });
await createServer(core).connect(new StdioServerTransport());
console.error("magpie-mcp: ready (stdio)");
