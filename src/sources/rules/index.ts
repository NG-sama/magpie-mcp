import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Entry, SourceAdapter } from "../../core/types.js";

/** Short CSS and UI rules. An agent fetches only the rules that fit its task. */
const FILE = fileURLToPath(new URL("./rules.json", import.meta.url));

export const rulesSource: SourceAdapter = {
  id: "rules",
  async readme(entry) {
    return [`Rule: ${entry.description}`, `Use when: ${entry.useWhen}`, `Avoid when: ${entry.avoidWhen}`].join("\n");
  },
  async load(): Promise<Entry[]> {
    const raw = JSON.parse(await readFile(FILE, "utf8")) as { rules: Array<Omit<Entry, "source" | "status">> };
    return raw.rules.map((r) => ({ ...r, status: "draft", source: { origin: "the owner's design notes", note: "Rewritten for this repo." } }));
  },
};
