// same-origin proxy so the resume PDF can embed the photo (bypasses CORS on the image host)
import { NextResponse } from "next/server";

// add hosts your resume photo is served from (comma-separated), e.g. your Supabase/R2/CDN host
const ALLOWED_HOSTS = (process.env.RESUME_PHOTO_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
const allowAllHttps = process.env.RESUME_PHOTO_ALLOW_ALL_HTTPS === "1" || ALLOWED_HOSTS.includes("*");

export async function GET(req: Request) {
    const raw = new URL(req.url).searchParams.get("url");
    if (!raw) return NextResponse.json({ error: "missing url" }, { status: 400 });

    let target: URL;
    try {
        target = new URL(raw, new URL(req.url).origin);
    } catch {
        return NextResponse.json({ error: "bad url" }, { status: 400 });
    }

    const sameSite = target.origin === new URL(req.url).origin;
    const hostAllowed = sameSite || allowAllHttps || ALLOWED_HOSTS.includes(target.hostname);
    if (!["http:", "https:"].includes(target.protocol) || !hostAllowed) {
        return NextResponse.json({ error: "host not allowed" }, { status: 403 });
    }

    try {
        const upstream = await fetch(target, { cache: "no-store" });
        if (!upstream.ok) return NextResponse.json({ error: "upstream failed" }, { status: 502 });
        const type = upstream.headers.get("content-type") ?? "";
        if (!type.startsWith("image/")) return NextResponse.json({ error: "not an image" }, { status: 415 });

        const buf = await upstream.arrayBuffer();
        return new NextResponse(buf, {
            headers: { "content-type": type, "cache-control": "private, max-age=300" },
        });
    } catch {
        return NextResponse.json({ error: "fetch failed" }, { status: 502 });
    }
}
