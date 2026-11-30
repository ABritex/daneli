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

const allowAllHttps = () => process.env.RESUME_PHOTO_ALLOW_ALL_HTTPS === "1" || allowedHosts().has("*");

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
    return (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
    );
}

function hostAllowed(target: URL, requestUrl: string) {
    if (isPrivateHost(target.hostname)) return false;
    if (target.origin === new URL(requestUrl).origin) return true;
    return allowAllHttps() || allowedHosts().has(target.hostname.toLowerCase());
}

// fetch an image for the pdf. no redirects off the allowlist and a hard size cap
export async function fetchImageAsDataUrl(rawUrl: string, requestUrl: string): Promise<string | null> {
    let target: URL;
    try {
        target = new URL(rawUrl);
    } catch {
        return null;
    }
    if (!["http:", "https:"].includes(target.protocol)) return null;

    try {
        for (let hop = 0; hop < 3; hop++) {
            if (!hostAllowed(target, requestUrl)) return null;

            const res = await fetch(target, {
                redirect: "manual",
                cache: "no-store",
                signal: AbortSignal.timeout(8000),
            });

            if (res.status >= 300 && res.status < 400) {
                const location = res.headers.get("location");
                if (!location) return null;
                target = new URL(location, target);
                if (!["http:", "https:"].includes(target.protocol)) return null;
                continue;
            }
            if (!res.ok) {
                console.warn("[safe-image] fetch not ok", res.status, target.hostname);
                return null;
            }

            const type = res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
            if (!IMAGE_TYPES.has(type)) {
                console.warn("[safe-image] unsupported type", type || "(none)", target.hostname);
                return null;
            }

            const declared = Number(res.headers.get("content-length") ?? 0);
            if (declared > MAX_BYTES) return null;

            const buffer = Buffer.from(await res.arrayBuffer());
            if (buffer.byteLength > MAX_BYTES) return null;

            return `data:${type};base64,${buffer.toString("base64")}`;
        }
    } catch (err) {
        console.warn("[safe-image] fetch failed", target.hostname, err);
    }

    return null;
}
