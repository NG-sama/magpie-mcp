/** Finds colors and CSS variables in a snippet that the palette does not define. */

const COLOR = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|\b(?:rgba?|hsla?)\([^)]*\)/g;
const VAR_USE = /var\(\s*--([a-zA-Z0-9_-]+)/g;
const VAR_DEF = /(?:^|[;{\s])--([a-zA-Z0-9_-]+)\s*:/g;

export function normalizeColor(c: string): string {
  let s = c.trim().toLowerCase().replace(/\s+/g, "");
  const m = s.match(/^#([0-9a-f]{3,4})$/);
  if (m) s = "#" + m[1]!.split("").map((ch) => ch + ch).join("");
  return s;
}

export interface TokenViolation {
  kind: "color" | "variable";
  value: string;
  line: number;
  hint?: string;
}

export function checkTokens(snippet: string, colors: Record<string, string>): { violations: TokenViolation[]; checked: { colors: number; variables: number } } {
  const allowedColors = new Map<string, string>();
  for (const [name, v] of Object.entries(colors)) allowedColors.set(normalizeColor(v), name);
  const allowedVars = new Set(Object.keys(colors));
  // Variables that the snippet defines itself are fine.
  for (const m of snippet.matchAll(VAR_DEF)) allowedVars.add(m[1]!);

  const violations: TokenViolation[] = [];
  let nColors = 0;
  let nVars = 0;
  const lines = snippet.split("\n");
  lines.forEach((text, i) => {
    for (const m of text.matchAll(COLOR)) {
      nColors++;
      if (!allowedColors.has(normalizeColor(m[0]))) violations.push({ kind: "color", value: m[0], line: i + 1, hint: "Use a palette variable, for example var(--accent)." });
    }
    for (const m of text.matchAll(VAR_USE)) {
      nVars++;
      if (!allowedVars.has(m[1]!)) violations.push({ kind: "variable", value: `--${m[1]}`, line: i + 1, hint: `Not in the palette. Known: ${[...Object.keys(colors)].slice(0, 6).join(", ")}, ...` });
    }
  });
  return { violations, checked: { colors: nColors, variables: nVars } };
}
