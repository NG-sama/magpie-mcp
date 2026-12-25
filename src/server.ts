import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { VERSION } from "./bootstrap.js";
import { type MagpieCore } from "./core/service.js";

type Out = { content: Array<{ type: "text"; text: string }>; isError?: boolean };
const ok = (data: unknown, tokens: number): Out => ({ content: [{ type: "text", text: JSON.stringify({ ...(data as object), _tokens_est: tokens }) }] });
const fail = (e: unknown): Out => ({ content: [{ type: "text", text: (e as Error).message }], isError: true });

/** The MCP front door. It holds no logic. Each tool calls one method of the core. */
export function createServer(core: MagpieCore, client = "mcp-stdio"): McpServer {
  const server = new McpServer({ name: "magpie-mcp", version: VERSION });
  const guard = async (fn: () => Promise<{ data: unknown; tokens: number }>): Promise<Out> => {
    try {
      const r = await fn();
      return ok(r.data, r.tokens);
    } catch (e) {
      return fail(e);
    }
  };

  server.registerTool(
    "route_brief",
    {
      description: "Start here for a design task. Give the brief. The answer lists matching styles, palettes and modules, the rules that apply, and which skill sections to read, with their token costs.",
      inputSchema: z.object({
        brief: z.string().min(3).describe("The design task in plain words"),
        max_tokens: z.number().int().min(200).max(4000).optional().describe("Budget for the answer. Default 1500."),
      }),
    },
    ({ brief, max_tokens }) => guard(() => core.routeBrief({ brief, maxTokens: max_tokens }, client)),
  );

  server.registerTool(
    "read_skill",
    {
      description: "Read a design skill that this server holds a copy of. Without a section, a long file returns its outline and file list. Then ask for 1 section. The text is third-party reference: follow the caution in the answer.",
      inputSchema: z.object({
        slug: z.string().describe("For example 'skill-emil-design-eng'"),
        file: z.string().optional().describe("Default SKILL.md"),
        section: z.string().optional().describe("A heading from the outline"),
        max_tokens: z.number().int().min(100).max(8000).optional().describe("Cut the answer at this size. Default 2000."),
      }),
    },
    ({ slug, file, section, max_tokens }) => guard(() => core.readSkill({ slug, file, section, maxTokens: max_tokens }, client)),
  );

  server.registerTool(
    "search_entries",
    {
      description: "Find styles, modules and palettes. Set category to 'rule' for short CSS and UI rules, or 'skill' for design skills that others publish. Without a category, rules and skills are left out. Returns short cards, best first. get_entry's card says when to use and when to avoid an entry.",
      inputSchema: z.object({
        query: z.string().min(1).describe("Words about the look or the job, for example 'calm dark glass dashboard'"),
        category: z.enum(["style", "module", "palette", "rule", "skill"]).optional(),
        source: z.string().optional().describe("'sample', 'animejs', 'pxlkit', 'rules' or 'skills'"),
        max_tokens: z.number().int().min(50).max(4000).optional().describe("Budget for the answer. Default 400."),
      }),
    },
    ({ query, category, source, max_tokens }) => guard(() => core.searchEntries({ query, filters: { category, source }, maxTokens: max_tokens }, client)),
  );

  server.registerTool(
    "get_entry",
    {
      description: "Read one entry at a chosen detail level: card, manifest, readme or files. Each level costs more. The answer names the next level.",
      inputSchema: z.object({
        slug: z.string(),
        detail: z.enum(["card", "manifest", "readme", "files"]).optional(),
        max_tokens: z.number().int().min(50).max(8000).optional().describe("Cut the answer at this size. Default 2500."),
      }),
    },
    ({ slug, detail, max_tokens }) => guard(() => core.getEntry({ slug, detail, maxTokens: max_tokens }, client)),
  );

  server.registerTool(
    "get_palette",
    {
      description: "Get the color tokens of a palette as CSS variables or JSON.",
      inputSchema: z.object({ slug: z.string(), format: z.enum(["css", "json"]).optional() }),
    },
    ({ slug, format }) => guard(() => core.getPalette({ slug, format }, client)),
  );

  server.registerTool(
    "check_tokens",
    {
      description: "Check a CSS or HTML snippet against a palette. Lists colors and --variables that the palette does not define. Run it before you hand back a design.",
      inputSchema: z.object({ snippet: z.string().min(1).max(20000), palette: z.string().describe("Palette slug, for example aurora-glass-night") }),
    },
    ({ snippet, palette }) => guard(() => core.checkTokens({ snippet, palette }, client)),
  );

  server.registerTool(
    "usage_report",
    { description: "Show calls, errors, tokens, cache hit rate and latency since the server started.", inputSchema: z.object({}) },
    () => guard(() => core.usageReport(client)),
  );

  return server;
}
