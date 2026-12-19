// Replays recorded runs. Nothing here calls an API. Each trace is a real `claude -p` run
// against the server, saved by demo/extract-trace.mjs.
const RUNS = [
  {
    id: "run-01",
    title: "Savings card",
    sub: "Run 1 · found a search bug",
    brief: "A savings card for a new user. Calm, dark, frosted glass. The card should animate in gently.",
    note: 'The search put animejs-draggable first for a fade-in. The word "in" matched almost every entry. The agent gave up on Anime.js and wrote a CSS keyframe. I fixed the search after this run. The recording is kept as it happened.',
  },
  {
    id: "run-02",
    title: "Savings card",
    sub: "Run 2 · after the search fix",
    brief: "A savings card for a new user. Calm, dark, frosted glass. The card should animate in gently.",
    note: "The search now finds animejs-animate. The agent still wrote a CSS keyframe, which is fair for a simple fade.",
  },
  {
    id: "run-03",
    title: "Welcome screen",
    sub: "Run 3 · 2 systems, API from memory",
    brief: "A welcome screen for a banking app. The logo outline draws itself line by line, then the headline text scrambles in. Dark frosted glass look.",
    note: "The agent picked noir-glass plus Anime.js SVG and text. The readme level returned only a pointer, so the agent wrote the Anime.js calls from memory. The animation may not work.",
  },
  {
    id: "run-04",
    title: "Welcome screen",
    sub: "Run 4 · with the real API files",
    brief: "The same welcome screen. This time the readme level returns the real .d.ts signatures of Anime.js.",
    note: "The agent read the real signatures before it wrote the code. It imported a path that does not exist (animate instead of animation), so the page is broken. The slug and the import path differ, and the search card did not show the path.",
  },
  {
    id: "run-05",
    title: "Welcome screen",
    sub: "Run 5 · import path on the cards",
    brief: "The same welcome screen. Search cards and entry cards now show the import path.",
    note: "The agent used the right folder names. It asked for the shared option types, which the server did not serve yet. It tried 3 built-in tools to find them. All 3 were disabled.",
  },
  {
    id: "run-06",
    title: "Welcome screen",
    sub: "Run 6 · with shared option types",
    brief: "The same welcome screen. The readme level now also returns the shared option types with their comments.",
    note: "The latest server. The agent read the option names and the named character sets of scrambleText.",
  },
];

const $ = (id) => document.getElementById(id);
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
const fmt = (n) => Number(n).toLocaleString("en-US");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

let baseline = { entries: 27, baselineTokens: 4632 };
try {
  baseline = await (await fetch("baseline.json")).json();
} catch {
  /* keep the defaults */
}
$("m-base").textContent = fmt(baseline.baselineTokens);
$("m-n").textContent = baseline.entries;

const traces = {};
for (const r of RUNS) traces[r.id] = await (await fetch(`traces/${r.id}.json`)).json();

let cur = 0;
let shown = 0;
let timer = null;

function parse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
function inputText(step) {
  return JSON.stringify(step.input).replace(/^\{|\}$/g, "").slice(0, 160);
}

function renderRuns() {
  $("runs").innerHTML = RUNS.map(
    (r, i) => `<button class="run" role="tab" type="button" aria-selected="${i === cur}" data-i="${i}"><b>${esc(r.title)}</b><span>${esc(r.sub)}</span></button>`,
  ).join("");
}

function renderTrace() {
  const t = traces[RUNS[cur].id];
  $("trace").innerHTML = t.steps
    .slice(0, shown)
    .map((s) => {
      const full = s.result ?? "";
      const body = full.slice(0, 1400);
      const cut = full.length > 1400 ? "\n[cut for display]" : "";
      return `<li><div class="top"><span class="tool">${esc(s.tool)}</span><span class="tok">${fmt(s.tokensOut ?? 0)} tok · ${s.latencyMs ?? "?"} ms</span></div><div class="in">${esc(inputText(s))}</div><details><summary>Result</summary><pre>${esc(body)}${cut}</pre></details></li>`;
    })
    .join("");
  const used = t.steps.slice(0, shown).reduce((n, s) => n + (s.tokensOut ?? 0), 0);
  $("m-used").textContent = fmt(used);
  $("m-fill").style.width = Math.min(100, (used / baseline.baselineTokens) * 100) + "%";
  const finished = shown >= t.steps.length;
  $("step").disabled = finished;
  $("skip").disabled = finished;
  $("play").textContent = timer ? "Pause" : finished ? "Replay" : "Play";
  renderResult();
}

function snippetOf(t) {
  const m = /```html\n([\s\S]*?)```/.exec(t.finalText);
  return m ? m[1] : "";
}

// GitHub Pages does not serve node_modules, so a hosted page loads the same Anime.js version from a CDN.
// Only the frame changes. The snippet on the page stays as the agent wrote it.
const LOCAL = ["127.0.0.1", "localhost"].includes(location.hostname);
const ANIME_CDN = "https://cdn.jsdelivr.net/npm/animejs@4.5.0/dist/";
const hostedPaths = (html) => (LOCAL ? html : html.replaceAll("/node_modules/animejs/dist/", ANIME_CDN));

function frameDoc(t, snippet) {
  const pal = t.steps.map((s) => (s.tool === "get_palette" ? parse(s.result)?.text : "")).find(Boolean) ?? "";
  const base = `<style>${pal}\nbody{margin:0;background:var(--bg,#0b0e1a);color:var(--text,#eef1f8);font-family:system-ui,sans-serif}</style>`;
  if (/<html[\s>]/i.test(snippet)) return snippet.replace(/<head[^>]*>/i, (m) => m + base);
  return `<!doctype html><meta charset="utf-8">${base}<body style="min-height:100vh;display:grid;place-items:center;padding:1rem">${snippet}</body>`;
}

let lastFrame = "";
function setFrame(html) {
  if (html === lastFrame) return;
  lastFrame = html;
  $("frame").srcdoc = html;
}

function renderResult() {
  const t = traces[RUNS[cur].id];
  const done = shown >= t.steps.length;
  const snippet = snippetOf(t);
  const chk = t.steps.filter((s) => s.tool === "check_tokens").map((s) => parse(s.result)).pop();
  const pal = t.steps.find((s) => s.tool === "get_palette")?.input.slug;
  const slugs = [...new Set(t.steps.filter((s) => s.tool === "get_entry").map((s) => s.input.slug))];
  const sources = new Set(slugs.map((s) => (s.startsWith("animejs-") ? "animejs" : "sample")));
  if (!done) {
    $("guard").innerHTML = '<span class="pill dim">The agent is still working…</span>';
    setFrame('<body style="margin:0;background:#0b0e1a;color:#aeb7cc;font:14px system-ui;display:grid;place-items:center;height:100vh">Waiting for the agent…</body>');
    $("code").textContent = "";
    $("stats").textContent = "";
    return;
  }
  const pills = [];
  if (chk) pills.push(`<span class="pill ${chk.ok ? "ok" : "bad"}">check_tokens: ${chk.ok ? "passed" : chk.violations.length + " problems"} · ${chk.checked.variables} variables, ${chk.checked.colors} raw colors</span>`);
  else pills.push('<span class="pill dim">check_tokens: not run</span>');
  if (pal) pills.push(`<span class="pill dim">palette: ${esc(pal)}</span>`);
  if (slugs.length) pills.push(`<span class="pill dim">entries read: ${esc(slugs.join(", "))}</span>`);
  if (sources.size > 1) pills.push('<span class="pill ok">2 sources in 1 answer</span>');
  $("guard").innerHTML = pills.join("");
  setFrame(frameDoc(t, hostedPaths(snippet)));
  $("code").textContent = snippet.trim();
  const r = t.result;
  $("stats").textContent = `${t.toolCalls} tool calls · ${fmt(t.serverTokensOut)} tokens from the server (estimate) · ${r.turns} agent turns · ${(r.durationMs / 1000).toFixed(1)} s · $${r.costUsd.toFixed(3)} for the whole run.`;
}

function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
function select(i) {
  stop();
  cur = i;
  shown = reduce ? traces[RUNS[i].id].steps.length : 0;
  $("brief").textContent = RUNS[i].brief;
  $("runnote").textContent = RUNS[i].note;
  renderRuns();
  renderTrace();
}
function tick() {
  const n = traces[RUNS[cur].id].steps.length;
  if (shown < n) shown++;
  if (shown >= n) stop();
  renderTrace();
}

$("runs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-i]");
  if (b) select(Number(b.dataset.i));
});
$("play").addEventListener("click", () => {
  const n = traces[RUNS[cur].id].steps.length;
  if (timer) {
    stop();
    renderTrace();
    return;
  }
  if (shown >= n) shown = 0;
  timer = setInterval(tick, 900);
  tick();
});
$("step").addEventListener("click", () => {
  stop();
  tick();
});
$("skip").addEventListener("click", () => {
  stop();
  shown = traces[RUNS[cur].id].steps.length;
  renderTrace();
});
$("reset").addEventListener("click", () => {
  stop();
  shown = 0;
  renderTrace();
});

select(0);
