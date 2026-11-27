// Measures the input tokens of a text through OpenRouter's Anthropic-style Messages endpoint.
// OpenRouter documents no free count endpoint, so each measurement is a small paid request.

export const ENDPOINT = "https://openrouter.ai/api/v1/messages";

/** A request needs some content. Each measurement subtracts the count of this prefix alone. */
const PREFIX = "Count:\n";

export interface CounterOptions {
  apiKey: string;
  model: string;
  /** Stop before the script sends more requests than this. */
  maxRequests?: number;
  fetchFn?: typeof fetch;
}

export function createCounter(opts: CounterOptions) {
  const fetchFn = opts.fetchFn ?? fetch;
  const maxRequests = opts.maxRequests ?? 200;
  const seen = new Map<string, Promise<number>>();
  let requests = 0;

  async function inputTokens(content: string): Promise<number> {
    if (requests >= maxRequests) throw new Error(`Stopped at the limit of ${maxRequests} requests.`);
    requests++;
    const res = await fetchFn(ENDPOINT, {
      method: "POST",
      headers: { authorization: `Bearer ${opts.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ model: opts.model, max_tokens: 1, messages: [{ role: "user", content }] }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`OpenRouter answered ${res.status}: ${text.slice(0, 300)}`);
    const usage = (JSON.parse(text) as { usage?: Record<string, number | null> }).usage;
    if (typeof usage?.input_tokens !== "number") throw new Error(`No usage.input_tokens in the answer: ${text.slice(0, 300)}`);
    // input_tokens leaves out cached tokens, so add them back.
    return usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
  }

  const cached = (content: string) => {
    let hit = seen.get(content);
    if (!hit) seen.set(content, (hit = inputTokens(content)));
    return hit;
  };

  return {
    /** Input tokens of the text, without the request wrapper. Can be off by a token at the join. */
    async count(text: string): Promise<number> {
      const base = await cached(PREFIX);
      const total = await cached(PREFIX + text);
      return total - base;
    },
    get requests() {
      return requests;
    },
  };
}
