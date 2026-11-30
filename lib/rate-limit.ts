import type { NextRequest } from "next/server";

type Bucket = { count: number; resetAt: number };

export function createRateLimiter({ windowMs, max }: { windowMs: number; max: number }) {
    const buckets = new Map<string, Bucket>();

    return {
        check(key: string) {
            const now = Date.now();
            const bucket = buckets.get(key);

            if (!bucket || bucket.resetAt <= now) {
                buckets.set(key, { count: 1, resetAt: now + windowMs });
                if (buckets.size > 1000) {
                    for (const [k, b] of buckets) {
                        if (b.resetAt <= now) buckets.delete(k);
                    }
                }
                return { ok: true as const, retryAfter: 0 };
            }

            bucket.count += 1;
            if (bucket.count > max) {
                return { ok: false as const, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
            }
            return { ok: true as const, retryAfter: 0 };
        },
    };
}

// vercel overwrites x-forwarded-for so the first hop is the client there
export function clientIp(req: NextRequest | Request) {
    const xff = req.headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0]?.trim() || "unknown";
    return req.headers.get("x-real-ip") || "unknown";
}
