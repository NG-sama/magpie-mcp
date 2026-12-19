// Replays recorded runs. Nothing here calls an API. Each trace is a real `claude -p` run
// against the server, saved by demo/extract-trace.mjs.
const RUNS = [
  {
    id: "run-01",
    works: true,
    title: "Savings card",
    sub: "Run 1 · found a search bug",
    brief: "A savings card for a new user. Calm, dark, frosted glass. The card should animate in gently.",
    note: 'The search put animejs-draggable first for a fade-in. The word "in" matched almost every entry. The agent gave up on Anime.js and wrote a CSS keyframe. I fixed the search after this run. The recording is kept as it happened.',
  },
  {
    id: "run-02",
    works: true,
    title: "Savings card",
    sub: "Run 2 · after the search fix",
    brief: "A savings card for a new user. Calm, dark, frosted glass. The card should animate in gently.",
    note: "The search now finds animejs-animate. The agent still wrote a CSS keyframe, which is fair for a simple fade.",
  },
  {
    id: "run-03",
    works: false,
    title: "Welcome screen",
    sub: "Run 3 · 2 systems, API from memory",
    brief: "A welcome screen for a banking app. The logo outline draws itself line by line, then the headline text scrambles in. Dark frosted glass look.",
    note: "The agent picked noir-glass plus Anime.js SVG and text. The readme level returned only a pointer, so the agent wrote the Anime.js calls from memory. The animation may not work.",
  },
  {
    id: "run-04",
    works: false,
    title: "Welcome screen",
    sub: "Run 4 · with the real API files",
    brief: "The same welcome screen. This time the readme level returns the real .d.ts signatures of Anime.js.",
    note: "The agent read the real signatures before it wrote the code. It imported a path that does not exist (animate instead of animation), so the page is broken. The slug and the import path differ, and the search card did not show the path.",
  },
  {
    id: "run-05",
    works: true,
    title: "Welcome screen",
    sub: "Run 5 · import path on the cards",
    brief: "The same welcome screen. Search cards and entry cards now show the import path.",
    note: "The agent used the right folder names. It asked for the shared option types, which the server did not serve yet. It tried 3 built-in tools to find them. All 3 were disabled.",
  },
  {
    id: "run-06",
    works: true,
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

async function load(url, fallback) {
  try {
    const r = await fetch(url);
    return r.ok ? await r.json() : fallback;
  } catch {
    return fallback;
  }
}
const baseline = await load("baseline.json", { entries: 27, baselineTokens: 4632 });
const search = (await load("../eval/results.json", { summary: { briefs: 23, passAt3: 1, tokensMean: 744, baselineTokens: 10082, entries: 49 } })).summary;
$("m-base").textContent = fmt(baseline.baselineTokens);
$("m-n").textContent = baseline.entries;

const traces = {};
for (const r of RUNS) traces[r.id] = await (await fetch(`traces/${r.id}.json`)).json();

let cur = 0;
let shown = 0;
let timer = null;

const ICON = {
  ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bad: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
};
const outcome = (r) => `<span class="outcome ${r.works ? "ok" : "bad"}">${r.works ? ICON.ok + "Works" : ICON.bad + "Motion fails"}</span>`;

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
  $("runlist").innerHTML = RUNS.map((r, i) => {
    const [name, what] = r.sub.split(" · ");
    return `<button class="run" type="button" aria-pressed="${i === cur}" data-i="${i}"><b>${esc(name)}</b><span>${esc(r.title)}</span><span>${esc(what)}</span>${outcome(r)}</button>`;
  }).join("");
}

// The server's tools in plain words. The tool name stays next to it.
const SAYS = { search_entries: "Search the catalog", get_palette: "Get the colors", get_entry: "Read a part", check_tokens: "Check the colors" };

function renderTrace(animate = false) {
  const t = traces[RUNS[cur].id];
  $("trace").innerHTML = t.steps
    .slice(0, shown)
    .map((s, i) => {
      const full = s.result ?? "";
      const body = full.slice(0, 1400);
      const cut = full.length > 1400 ? "\n[cut for display]" : "";
      return `<li${animate && i === shown - 1 ? ' class="new"' : ""}><div class="top"><b>${esc(SAYS[s.tool] ?? s.tool)}</b><span class="tok">${fmt(s.tokensOut ?? 0)} tokens · ${s.latencyMs ?? "?"} ms</span></div><div class="in">${esc(s.tool)} ${esc(inputText(s))}</div><details><summary>Show the answer</summary><pre>${esc(body)}${cut}</pre></details></li>`;
    })
    .join("") || '<li class="empty">Press Play to watch the requests arrive one by one.</li>';
  $("trace").scrollTop = timer ? $("trace").scrollHeight : 0;
  const used = t.steps.slice(0, shown).reduce((n, s) => n + (s.tokensOut ?? 0), 0);
  $("m-used").textContent = fmt(used);
  $("m-fill").style.width = Math.min(100, (used / baseline.baselineTokens) * 100) + "%";
  const finished = shown >= t.steps.length;
  $("step").disabled = finished;
  $("skip").disabled = finished;
  $("reset").disabled = shown === 0;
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
    $("guard").innerHTML = "";
    $("outcome").innerHTML = "";
    setFrame('<body style="margin:0;background:#0b0e1a;color:#aeb7cc;font:14px system-ui;display:grid;place-items:center;height:100vh">The result shows here after the last request.</body>');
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
  $("outcome").innerHTML = outcome(RUNS[cur]);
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
  shown = traces[RUNS[i].id].steps.length;
  $("brief").textContent = RUNS[i].brief;
  $("runnote").textContent = RUNS[i].note;
  $("frame").className = RUNS[i].title === "Savings card" ? "short" : "";
  renderRuns();
  renderTrace();
}
function tick() {
  const n = traces[RUNS[cur].id].steps.length;
  if (shown < n) shown++;
  renderTrace(true);
  if (shown >= n) {
    stop();
    $("play").textContent = "Replay";
  }
}

$("runlist").addEventListener("click", (e) => {
  const b = e.target.closest("[data-i]");
  if (!b) return;
  select(Number(b.dataset.i));
  $("runlist").children[cur].focus();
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

/* Tab 1: the idea, told with the data of run 6. */
const hero = traces["run-06"];
const sum = (steps) => steps.reduce((n, s) => n + (s.tokensOut ?? 0), 0);
const byTool = (name) => hero.steps.filter((s) => s.tool === name);
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
$("s-calls").textContent = hero.steps.length;
$("steps").innerHTML = [
  ["Search", "It describes the look in plain words, such as “dark frosted glass”. The server answers with short cards.", byTool("search_entries")],
  ["Choose the colors", "It takes 1 palette. Every color in the screen has a name from here on.", byTool("get_palette")],
  ["Read the parts", "It opens the style and the motion modules, down to the real function names.", byTool("get_entry")],
  ["Check the code", "The server compares the finished code with the palette. This run passed.", byTool("check_tokens")],
].map(([h, p, st]) => `<li><h3>${h}</h3><p>${p}</p><p class="cost">${count(st.length, "request")}, ${fmt(sum(st))} tokens</p></li>`).join("");

const JOBS = {
  "aurora-glass": "Style. It gives the frosted panels and the soft color behind them.",
  "aurora-glass-night": "Palette. It holds the dark colors that the screen uses.",
  "animejs-svg": "Motion module. It draws the logo line by line.",
  "animejs-text": "Motion module. It scrambles the headline into place.",
  "animejs-animate": "Motion module. It is the basic animation call of Anime.js.",
};
const parts = [...new Set(hero.steps.filter((s) => s.tool === "get_entry" || s.tool === "get_palette").map((s) => s.input.slug))];
const SPOTS = [3, 9, 14, 19, 25];
$("p-n").textContent = parts.length;
$("tiles").innerHTML = Array.from({ length: baseline.entries }, (_, i) => {
  const slug = parts[SPOTS.indexOf(i)];
  return slug
    ? `<button class="tile" type="button" data-slug="${esc(slug)}" aria-pressed="false" aria-label="${esc(slug)}" title="${esc(slug)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" fill="currentColor"/></svg></button>`
    : '<span class="tile" aria-hidden="true"></span>';
}).join("");
function showPart(slug) {
  for (const b of $("tiles").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.slug === slug));
  const used = sum(hero.steps.filter((s) => s.input.slug === slug));
  $("partinfo").innerHTML = `<b>${esc(slug)}</b><span>${esc(JOBS[slug] ?? "")} The server sent ${fmt(used)} tokens about it.</span>`;
}
showPart(parts.includes("animejs-text") ? "animejs-text" : parts[0]);
let bird = null;
$("tiles").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  showPart(b.dataset.slug);
  if (!bird) return;
  document.body.classList.add("flying");
  bird.steal(b).finally(() => document.body.classList.remove("flying"));
});

function playHero() {
  const f = $("heroframe");
  f.srcdoc = "";
  f.srcdoc = frameDoc(hero, hostedPaths(snippetOf(hero)));
}
$("heroreplay").addEventListener("click", playHero);

/* Tab 3: the gains. */
const less = (n, base) => Math.round((1 - n / base) * 100) + "%";
$("g-pct").textContent = less(search.tokensMean, search.baselineTokens);
$("g-briefs").textContent = search.briefs;
$("g-entries").textContent = search.entries;
$("g-pass").textContent = `${Math.round(search.passAt3 * search.briefs)} of ${search.briefs}`;
const plot = (n, max, cls = "", extra = "") => `<span class="plot"><i class="${cls}" style="width:${(n / max) * 100}%"></i><span>${fmt(n)}${extra}</span></span>`;
$("chart-search").innerHTML = `
  <div class="row"><span class="name">Ask magpie-mcp<small>1 search and 3 cards, on average</small></span>${plot(search.tokensMean, search.baselineTokens)}</div>
  <div class="row"><span class="name">Read everything<small>all ${search.entries} entries</small></span>${plot(search.baselineTokens, search.baselineTokens, "base")}</div>`;
$("chart-runs").innerHTML = RUNS.map((r, i) => {
  const t = traces[r.id];
  return `<button class="row" type="button" data-run="${i}" aria-label="Watch run ${i + 1}: ${fmt(t.serverTokensOut)} tokens"><span class="name">Run ${i + 1}<small>${esc(r.title)}</small></span>${plot(t.serverTokensOut, baseline.baselineTokens, "", outcome(r))}</button>`;
}).join("") + `<div class="row"><span class="name">Read everything<small>all ${baseline.entries} entries</small></span>${plot(baseline.baselineTokens, baseline.baselineTokens, "base")}</div>`;
$("runtable").innerHTML = RUNS.map((r, i) => {
  const t = traces[r.id];
  return `<tr><td>Run ${i + 1}</td><td class="num">${t.toolCalls}</td><td class="num">${fmt(t.serverTokensOut)}</td><td class="num">${less(t.serverTokensOut, baseline.baselineTokens)}</td><td class="num">${(t.result.durationMs / 1000).toFixed(1)} s</td><td class="num">$${t.result.costUsd.toFixed(3)}</td><td>${outcome(r)}</td></tr>`;
}).join("");
$("chart-runs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-run]");
  if (!b) return;
  go("runs");
  select(Number(b.dataset.run));
});

/* Tabs. The address keeps the open tab, so a link can point at it. */
const TABS = ["idea", "runs", "gains"];
let open = "";
function show(name) {
  if (name === open) return;
  open = name;
  stop();
  for (const t of TABS) {
    const on = t === name;
    $(`tab-${t}`).setAttribute("aria-selected", String(on));
    $(`tab-${t}`).tabIndex = on ? 0 : -1;
    $(`panel-${t}`).hidden = !on;
  }
  // A frame plays its motion when it loads, so load it when the reader can see it.
  if (name === "idea") playHero();
  if (name === "runs") {
    lastFrame = "";
    select(cur);
  }
}
function go(name) {
  history.pushState(null, "", `#${name}`);
  show(name);
  scrollTo(0, 0);
}
const fromHash = () => show(TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "idea");
addEventListener("popstate", fromHash);
document.querySelector(".tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (b) go(b.dataset.tab);
});
document.querySelector(".tabs").addEventListener("keydown", (e) => {
  const i = TABS.indexOf(open);
  const next = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  go(TABS[next]);
  $(`tab-${TABS[next]}`).focus();
});
for (const b of document.querySelectorAll("[data-go]")) {
  b.addEventListener("click", () => {
    go(b.dataset.go);
    $(`panel-${b.dataset.go}`).focus({ preventScroll: true });
  });
}

/* Themes. The small script in <head> sets the first one. */
const root = document.documentElement;
const themePanel = $("themes");
function togglePanel(openIt) {
  themePanel.hidden = !openIt;
  $("themebtn").setAttribute("aria-expanded", String(openIt));
}
for (const r of themePanel.querySelectorAll("input")) r.checked = r.value === root.dataset.theme;
// The photo breaks into bigger and bigger blocks until it is the sprite, or the other way round.
let morphTimer = null;
function morphAvatar(toPixel) {
  const box = $("avatar");
  const canvas = box.querySelector("canvas");
  const photo = box.querySelector(".photo");
  const sprite = box.querySelector(".sprite");
  clearInterval(morphTimer);
  const stop = () => {
    clearInterval(morphTimer);
    canvas.hidden = true;
    box.classList.remove("morph");
  };
  stop();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !photo.naturalWidth || !sprite.naturalWidth) return;
  const frames = [[photo, 280], [photo, 192], [photo, 140], [photo, 96], [sprite, 96]];
  if (!toPixel) frames.reverse();
  const draw = ([img, size]) => {
    canvas.width = canvas.height = size;
    canvas.getContext("2d").drawImage(img, 0, 0, size, size);
  };
  draw(frames.shift());
  canvas.hidden = false;
  box.classList.add("morph");
  morphTimer = setInterval(() => (frames.length ? draw(frames.shift()) : stop()), 110);
}
themePanel.addEventListener("change", (e) => {
  const was = root.dataset.style === "pixel";
  root.dataset.theme = e.target.value;
  root.dataset.style = e.target.value.split("-")[0];
  const is = root.dataset.style === "pixel";
  if (was !== is) morphAvatar(is);
  try {
    localStorage.setItem("magpie-demo-theme", e.target.value);
  } catch {
    /* the choice lasts until the page closes */
  }
  // A ?theme= in the address would win over the new choice on reload.
  const url = new URL(location.href);
  url.searchParams.delete("theme");
  history.replaceState(null, "", url);
});
$("themebtn").addEventListener("click", () => {
  togglePanel(themePanel.hidden);
  if (!themePanel.hidden) themePanel.querySelector(":checked")?.focus();
});
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || themePanel.hidden) return;
  togglePanel(false);
  $("themebtn").focus();
});
addEventListener("pointerdown", (e) => {
  if (!themePanel.hidden && !e.target.closest(".theming")) togglePanel(false);
});

// The React preview runs only on your own computer.
if (!LOCAL) $("preview").replaceWith("http://127.0.0.1:8781/");
fromHash();

// The bird shows only while it flies to a tile, so it never covers text.
// It is decoration, so the page works without it.
import("../sample-registry/modules/magpie-mascot/magpie.js")
  .then(({ createMagpie }) => {
    bird = createMagpie({ scale: 3, wander: false, storageKey: null });
  })
  .catch(() => {});
