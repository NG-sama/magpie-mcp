import { estimateTokens } from "./tokens.js";

export interface Fitted<T> {
  items: T[];
  dropped: number;
  tokens: number;
}

/** Keep items in order until the next one would pass maxTokens. The list must be sorted best first. */
export function fitToBudget<T>(items: T[], maxTokens: number, render: (item: T) => string = (i) => JSON.stringify(i)): Fitted<T> {
  const kept: T[] = [];
  let tokens = 0;
  for (const item of items) {
    const cost = estimateTokens(render(item));
    if (kept.length > 0 && tokens + cost > maxTokens) break;
    kept.push(item);
    tokens += cost;
  }
  return { items: kept, dropped: items.length - kept.length, tokens };
}

/** Cut text at maxTokens and say so. */
export function truncateToBudget(text: string, maxTokens: number): { text: string; truncated: boolean; tokens: number } {
  const max = Math.max(1, maxTokens) * 4;
  if (Buffer.byteLength(text, "utf8") <= max) return { text, truncated: false, tokens: estimateTokens(text) };
  const cut = Buffer.from(text, "utf8").subarray(0, max).toString("utf8").replace(/�$/, "");
  return { text: cut + "\n[truncated]", truncated: true, tokens: maxTokens };
}
