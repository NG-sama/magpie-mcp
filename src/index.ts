#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createCore, defaultUsageFile } from "./bootstrap.js";
import { createServer } from "./server.js";

// stdout carries the MCP messages. Log to stderr only.
const core = await createCore({ usageFile: process.env.MAGPIE_USAGE_FILE ?? defaultUsageFile() });
// The first message picks the protocol: 2026-07-28, or the 2025 versions that start with "initialize".
serveStdio(() => createServer(core));
console.error("magpie-mcp: ready (stdio)");
