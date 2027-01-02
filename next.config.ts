import type { NextConfig } from "next";

function s3RemotePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
    const patterns: NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> = [
        { protocol: "https", hostname: "i.ytimg.com" },
    ];
    for (const value of [process.env.AWS_ENDPOINT_URL_S3, process.env.S3_PUBLIC_BASE_URL]) {
        if (!value) continue;
        try {
            const u = new URL(value);
            if (u.protocol === "https:" || u.protocol === "http:") {
                patterns.push({ protocol: u.protocol.replace(":", "") as "http" | "https", hostname: u.hostname });
            }
        } catch {}
    }
    return patterns;
}

const storagePrefix = (() => {
    const endpoint = process.env.AWS_ENDPOINT_URL_S3?.replace(/\/$/, "");
    const bucket = process.env.S3_BUCKET?.replace(/^\//, "").replace(/\/$/, "");
    const prefix = endpoint && bucket ? `${endpoint}/${bucket}/` : "";
    if (!prefix) {
        console.warn("[next.config] Missing AWS_ENDPOINT_URL_S3/S3_BUCKET; /media rewrites and media proxy are disabled.");
    }
    return prefix;
})();

const production = process.env.VERCEL_ENV === "production" && process.env.NODE_ENV === "production";
const ga4 = production && process.env.DANELI_GA4 === "1";

const CSP = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline' https://vercel.live" + (ga4 ? " https://www.googletagmanager.com/gtag/js" : ""),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https://vercel.live" + (ga4 ? " https://www.google-analytics.com https://region1.google-analytics.com" : ""),
    "frame-src 'self' https://www.youtube-nocookie.com https://vercel.live",
    "worker-src 'self' blob:",
    "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
    cacheComponents: true,
    partialPrefetching: true,
    env: {
        NEXT_PUBLIC_DANELI_GA4: ga4 ? "1" : "0",
        NEXT_PUBLIC_DANELI_WEB: production && process.env.DANELI_WEB_ANALYTICS === "1" ? "1" : "0",
        NEXT_PUBLIC_DANELI_SPEED: production && process.env.DANELI_SPEED_INSIGHTS === "1" ? "1" : "0",
        NEXT_PUBLIC_MEDIA_STORAGE_PREFIX: storagePrefix,
    },
    images: {
        remotePatterns: s3RemotePatterns(),
    },
    async rewrites() {
        return storagePrefix
            ? [
                  {
                      source: "/media/:path*",
                      destination: `${storagePrefix}:path*`,
                  },
              ]
            : [];
    },
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    ...(process.env.VERCEL_ENV === "preview" ? [{ key: "X-Robots-Tag", value: "noindex" }] : []),
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin" },
                    { key: "X-Frame-Options", value: "SAMEORIGIN" },
                    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
                    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
                    ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: CSP }] : []),
                ],
            },
        ];
    },
    turbopack: {
        rules: {
            // tailwind handles global stylesheets. skip *.module.css so turbopack's
            // native css-module class names stay intact
            "*.css": {
                condition: { not: { path: /\.module\.css$/ } },
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

export default nextConfig;
