import { readLimited } from "./read-limited";

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

function allowedHosts() {
    const hosts = new Set(
        (process.env.RESUME_PHOTO_HOSTS ?? "")
            .split(",")
            .map((host) => host.trim().toLowerCase())
            .filter(Boolean),
    );
    for (const value of [process.env.AWS_ENDPOINT_URL_S3, process.env.S3_PUBLIC_BASE_URL]) {
        if (!value) continue;
        try {
            hosts.add(new URL(value).hostname.toLowerCase());
        } catch {}
    }
    return hosts;
}

// block loopback/link-local/private ranges + cloud metadata
function isPrivateHost(hostname: string) {
    const host = hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
    if (host === "metadata.google.internal" || host === "169.254.169.254") return true;
    if (host.startsWith("[")) return true;

    const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
    if (!match) return false;
    const a = Number(match[1]);
    const b = Number(match[2]);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

// Fetch only the configured HTTPS origin. Never inherit the request Host or follow redirects.
export async function fetchImageAsDataUrl(rawUrl: string): Promise<string | null> {
    if (!rawUrl) return null;
    try {
        const target = new URL(rawUrl);
        if (target.protocol !== "https:" || target.port || target.username || target.password || isPrivateHost(target.hostname) || !allowedHosts().has(target.hostname)) return null;

        const res = await fetch(target, {
            redirect: "error",
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
        });
        const type = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
        if (!res.ok || !IMAGE_TYPES.has(type) || Number(res.headers.get("content-length")) > MAX_BYTES) {
            await res.body?.cancel();
            return null;
        }
        const buffer = await readLimited(res, MAX_BYTES);
        return buffer?.length ? `data:${type};base64,${buffer.toString("base64")}` : null;
    } catch {
        return null;
    }
}
