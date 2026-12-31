import { createHmac, randomBytes } from "node:crypto";

const salt = randomBytes(32);

// Per warm process only. A single fixed window bounds both memory and total work.
export function createRateLimiter({ windowMs, max, total }: { windowMs: number; max: number; total: number }) {
    const counts = new Map<string, number>();
    let timer: NodeJS.Timeout | undefined;
    let remaining = total;
    let resetAt = 0;

    function reset() {
        counts.clear();
        remaining = total;
        resetAt = 0;
    }

    return {
        check(identity: string) {
            const now = Date.now();
            if (now >= resetAt) {
                reset();
                resetAt = now + windowMs;
                clearTimeout(timer);
                timer = setTimeout(reset, windowMs);
                timer.unref();
            }
            const key = createHmac("sha256", salt).update(identity).digest("hex");
            const used = counts.get(key) ?? 0;
            if (used >= max || remaining === 0) {
                return { ok: false, retryAfter: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
            }
            counts.set(key, used + 1);
            remaining--;
            return { ok: true, retryAfter: 0 };
        },
    };
}

export function crossSite(req: Request) {
    const origin = req.headers.get("origin");
    if (req.headers.get("sec-fetch-site") === "cross-site") return true;
    if (origin === null) return false;

    // Next can reconstruct req.url with an internal hostname behind a reverse proxy.
    // Compare the browser's serialized Origin with the actual HTTP Host, including its port.
    const url = new URL(req.url);
    const host = req.headers.get("host") ?? url.host;
    const protocol = process.env.VERCEL === "1" ? "https:" : url.protocol;
    return origin !== `${protocol}//${host}`;
}

// Only trust forwarding information supplied by the deployment platform.
export function clientIp(req: Request) {
    if (process.env.VERCEL !== "1") return "local";
    return req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}
