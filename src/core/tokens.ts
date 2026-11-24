/**
 * Token estimate: bytes divided by 4. This is a rough rule, not a count.
 * For an exact count, call the Claude API endpoint POST /v1/messages/count_tokens.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(Buffer.byteLength(text, "utf8") / 4);
}
