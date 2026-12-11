/**
 * Fixed-window counter in memory. Each installation runs a single server
 * process; with several, every one of them would count on its own.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const windows = new Map<string, { count: number; resetAt: number }>();

  /** Counts one use. Returns 0 if allowed, or the seconds left to wait. */
  return function hit(key: string, now = Date.now()): number {
    const current = windows.get(key);
    if (!current || current.resetAt <= now) {
      for (const [other, { resetAt }] of windows) if (resetAt <= now) windows.delete(other);
      windows.set(key, { count: 1, resetAt: now + windowMs });
      return 0;
    }
    current.count += 1;
    return current.count > limit ? Math.ceil((current.resetAt - now) / 1000) : 0;
  };
}
