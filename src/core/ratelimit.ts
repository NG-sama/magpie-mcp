/** A token bucket. Each client has its own bucket. The clock is a parameter so tests need no timers. */
export class TokenBucketLimiter {
  private buckets = new Map<string, { tokens: number; last: number }>();

  constructor(
    private capacity: number,
    private refillPerSecond: number,
    private now: () => number = () => Date.now(),
  ) {}

  /** Returns 0 when the call may go on. Returns the wait in milliseconds when it may not. */
  take(client: string, cost = 1): number {
    const t = this.now();
    const b = this.buckets.get(client) ?? { tokens: this.capacity, last: t };
    b.tokens = Math.min(this.capacity, b.tokens + ((t - b.last) / 1000) * this.refillPerSecond);
    b.last = t;
    let wait = 0;
    if (b.tokens >= cost) b.tokens -= cost;
    else wait = Math.ceil(((cost - b.tokens) / this.refillPerSecond) * 1000);
    this.buckets.set(client, b);
    return wait;
  }
}
