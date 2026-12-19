// A tiny static server for the demo. Run: pnpm demo
// It serves this repo's folder, so the demo can load traces and the animejs files.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PORT = Number(process.env.PORT ?? 8780);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
// Only these folders are public. Nothing else in the repo is served.
const ALLOWED = ["demo/", "node_modules/animejs/dist/", "sample-registry/", "eval/results.json"];

createServer(async (req, res) => {
  try {
    let rel = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname).replace(/^\/+/, "");
    // The page uses relative paths such as traces/run-01.json, so it must live under /demo/.
    if (rel === "" || rel === "demo") {
      res.writeHead(302, { location: "/demo/" }).end();
      return;
    }
    if (rel === "demo/") rel = "demo/index.html";
    const file = path.resolve(ROOT, rel);
    const inside = file.startsWith(ROOT + path.sep);
    const allowed = ALLOWED.some((a) => rel.startsWith(a)) && !rel.includes("..");
    if (!inside || !allowed || !(await stat(file)).isFile()) {
      res.writeHead(404).end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`demo: http://127.0.0.1:${PORT}/`));
