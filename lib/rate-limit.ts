import { isRedisConfigured, redis } from "./redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const memoryStore = new Map<string, { count: number; expiresAt: number }>();

function pruneExpiredMemoryEntries(now: number): void {
  if (memoryStore.size <= 2000) return;
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAt <= now) {
      memoryStore.delete(key);
    }
  }
}

function checkMemoryRateLimit(key: string, limit: number, windowSec: number): RateLimitResult {
  const now = Date.now();
  pruneExpiredMemoryEntries(now);

  const existing = memoryStore.get(key);
  if (!existing || existing.expiresAt <= now) {
    const expiresAt = now + windowSec * 1000;
    memoryStore.set(key, { count: 1, expiresAt });
    if (1 > limit) {
      return { allowed: false, remaining: 0, retryAfterSec: Math.max(1, windowSec) };
    }
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSec: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSec: 0,
  };
}

export function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  const xffRaw = req.headers.get("x-forwarded-for");
  const xffIp = xffRaw ? xffRaw.split(",")[0]?.trim() : "";
  const realIp = req.headers.get("x-real-ip")?.trim();

  const raw = cfIp || xffIp || realIp || "unknown";
  const sanitized = raw.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64);
  return sanitized || "unknown";
}

export async function checkRateLimit(
  namespace: string,
  identifier: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.DISABLE_RATE_LIMIT_FOR_E2E === "true"
  ) {
    return { allowed: true, remaining: limit, retryAfterSec: 0 };
  }

  const normalizedId = identifier.trim().toLowerCase().slice(0, 120) || "unknown";
  const key = `rl:${namespace}:${normalizedId}`;

  if (isRedisConfigured() && redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, windowSec);
      }

      if (count > limit) {
        const ttl = await redis.ttl(key);
        if (ttl === -1) {
          await redis.expire(key, windowSec);
        }
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: ttl > 0 ? ttl : windowSec,
        };
      }

      return {
        allowed: true,
        remaining: Math.max(0, limit - count),
        retryAfterSec: 0,
      };
    } catch {
      // Fall back to in-memory limiter if Redis is temporarily unavailable
    }
  }

  return checkMemoryRateLimit(key, limit, windowSec);
}
