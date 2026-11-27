import { describe, expect, it } from "vitest";
import { createCounter, ENDPOINT } from "./openrouter.js";

/** A fake server: 1 token per character, plus a wrapper of 10. */
function fake(calls: Array<{ url: string; body: any; auth: string | null }>): typeof fetch {
  return (async (url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    calls.push({ url: String(url), body, auth: new Headers(init?.headers).get("authorization") });
    return new Response(JSON.stringify({ usage: { input_tokens: body.messages[0].content.length + 10, output_tokens: 1 } }));
  }) as typeof fetch;
}

describe("openrouter counter", () => {
  it("subtracts the baseline request and asks for 1 output token", async () => {
    const calls: Array<{ url: string; body: any; auth: string | null }> = [];
    const c = createCounter({ apiKey: "k", model: "m", fetchFn: fake(calls) });
    expect(await c.count("hello")).toBe(5);
    expect(calls[0]).toMatchObject({ url: ENDPOINT, auth: "Bearer k", body: { model: "m", max_tokens: 1 } });
    expect(c.requests).toBe(2);
  });

  it("does not pay twice for the same text", async () => {
    const c = createCounter({ apiKey: "k", model: "m", fetchFn: fake([]) });
    await c.count("hello");
    await c.count("hello");
    expect(c.requests).toBe(2);
  });

  it("stops at the request limit", async () => {
    const c = createCounter({ apiKey: "k", model: "m", maxRequests: 2, fetchFn: fake([]) });
    await c.count("a");
    await expect(c.count("b")).rejects.toThrow("limit of 2");
  });

  it("reports an error answer without the key", async () => {
    const c = createCounter({ apiKey: "secret-key", model: "m", fetchFn: (async () => new Response("no credit", { status: 402 })) as typeof fetch });
    const err = await c.count("a").catch((e: Error) => e);
    expect((err as Error).message).toContain("402");
    expect((err as Error).message).not.toContain("secret-key");
  });
});
