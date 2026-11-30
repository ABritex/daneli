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

const CSP = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://vercel.live",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://www.google.com https://www.googleadservices.com https://*.g.doubleclick.net https://vercel.live",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://www.googletagmanager.com https://vercel.live",
    "worker-src 'self' blob:",
    "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
    cacheComponents: true,
    partialPrefetching: true,
    env: {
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
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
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
