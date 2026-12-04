import { Redis } from "@upstash/redis";

function createRedisClient(): Redis {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.KV_REST_API_TOKEN?.trim();

  if (!url || !token) {
    // Return a stub proxy that rejects cleanly so callers fall back to local JSON store without hardcoded credentials
    return new Proxy({} as Redis, {
      get(_target, prop) {
        return async () => {
          throw new Error(`Upstash Redis is not configured (missing UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN) when calling redis.${String(prop)}`);
        };
      },
    });
  }

  return new Redis({ url, token });
}

export const redis: Redis = createRedisClient();

export function isRedisConfigured(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim()) &&
      (process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.KV_REST_API_TOKEN?.trim())
  );
}

export function getRedisEndpointHost(): string {
  const raw = process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim();
  if (!raw) return "Local JSON Fallback (Redis belum dikonfigurasi)";
  try {
    return new URL(raw).origin;
  } catch {
    return "Configured via ENV";
  }
}

// Redis Keys
export const REDIS_KEYS = {
  CURRICULUM: "dentsweb:lms:curriculum",
  STYLES: "dentsweb:lms:styles",
  PROMPTS: "dentsweb:lms:prompts",
  DICTIONARY: "dentsweb:lms:dictionary",
  VFX: "dentsweb:lms:vfx",
  UPDATES: "dentsweb:lms:updates",
  CMS_DATA: "dentsweb:cms:data",
  MEMBER_PROGRESS: (email: string) => `dentsweb:member:progress:${email.toLowerCase().trim()}`,
  MEMBER_PROFILE: (email: string) => `dentsweb:member:profile:${email.toLowerCase().trim()}`,
  USERS: "dentsweb:users",
  DISCOUNTS: "dentsweb:discounts",
  PAYMENTS: (orderId: string) => `dentsweb:payments:${orderId}`,
  PAYMENT_INDEX: "dentsweb:payments:index",
  ONLINE_LEARNERS: "dentsweb:learners:online",
  PASSWORD_RESETS: "dentsweb:password_resets",
  PASSWORD_RESET_TOKEN: (tokenHash: string) => `dentsweb:reset_token:${tokenHash}`,
  MAGIC_LINK_TOKEN: (tokenHash: string) => `dentsweb:magic_token:${tokenHash}`,
  CERTIFICATE: (code: string) => `dentsweb:certificate:${code.toUpperCase().trim()}`,
  CERTIFICATE_BY_EMAIL: (email: string) => `dentsweb:certificate:email:${email.toLowerCase().trim()}`,
  CERTIFICATE_INDEX: "dentsweb:certificate:index",
  SHOWCASE: "dentsweb:community:showcase",
  LESSON_QA: "dentsweb:community:qa",
  AUDIT_LOGS: "dentsweb:audit:logs",
  ANALYTICS: "dentsweb:analytics",
};

export interface SumopodConfig {
  apiKey: string;
  apiUrl: string;
  webhookToken: string;
  signingSecret: string;
  defaultPrice: number;
  allowSimulation: boolean;
}

export function getSumopodConfig(): SumopodConfig {
  const apiKey = process.env.SUMOPOD_API_KEY?.trim() || "";
  const apiUrl = process.env.SUMOPOD_API_URL?.trim() || "https://api-pay.sumopod.com/api/v1";
  const webhookToken = process.env.SUMOPOD_WEBHOOK_TOKEN?.trim() || "";
  const signingSecret = (process.env.SUMOPOD_SIGNING_SECRET || process.env.SUMOPOD_WEBHOOK_SECRET || "").trim();
  const parsedPrice = Number(process.env.DEFAULT_COURSE_PRICE || "149000");
  const defaultPrice = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 149000;
  const allowSimulation = process.env.SUMOPOD_ALLOW_SIMULATION === "true";

  return {
    apiKey,
    apiUrl,
    webhookToken,
    signingSecret,
    defaultPrice,
    allowSimulation,
  };
}
