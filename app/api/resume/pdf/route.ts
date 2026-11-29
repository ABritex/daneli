import { NextResponse } from "next/server";
import type { ResumeData } from "@/features/resume-page/lib/resume-pdf";

const ALLOWED_HOSTS = (process.env.RESUME_PHOTO_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
const allowAllHttps = process.env.RESUME_PHOTO_ALLOW_ALL_HTTPS === "1" || ALLOWED_HOSTS.includes("*");

async function fetchPhotoDataUrl(url: string): Promise<string | null> {
    try {
        const target = new URL(url);
        if (!["http:", "https:"].includes(target.protocol)) return null;
        const hostAllowed = allowAllHttps || ALLOWED_HOSTS.length === 0 || ALLOWED_HOSTS.includes(target.hostname);
        if (!hostAllowed) return null;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
            console.warn("[resume-pdf api] photo fetch not ok", res.status, url);
            return null;
        }
        let contentType = res.headers.get("content-type") || "";
        if (!contentType.startsWith("image/")) {
            // try to infer or default
            if (url.match(/\.png$/i)) contentType = "image/png";
            else if (url.match(/\.webp$/i)) contentType = "image/webp";
            else contentType = "image/jpeg";
        }
        const buf = Buffer.from(await res.arrayBuffer());
        const base64 = buf.toString("base64");
        return `data:${contentType};base64,${base64}`;
    } catch (e) {
        console.warn("[resume-pdf api] photo fetch failed", url, e);
        return null;
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const resume = body?.resume as ResumeData | undefined;
        if (!resume || !resume.profile) {
            return NextResponse.json({ error: "Invalid resume data" }, { status: 400 });
        }

        const photoUrl = resume.profile.photoUrl?.trim();
        let photoDataUrl: string | null = null;
        if (photoUrl && /^https?:\/\//i.test(photoUrl)) {
            photoDataUrl = await fetchPhotoDataUrl(photoUrl);
        } else if (photoUrl) {
            // relative URL - could try to fetch from same origin, skip for now
            photoDataUrl = null;
        }

        const { createResumeElement } = await import("@/features/resume-page/lib/resume-pdf");
        const { pdf } = await import("@react-pdf/renderer");
        const doc = await createResumeElement(resume, photoDataUrl);
        const blob = await pdf(doc).toBlob();
        const arrayBuffer = await blob.arrayBuffer();

        const name = (resume.profile.name || "Resume").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_");
        return new NextResponse(arrayBuffer, {
            status: 200,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${name}_Resume.pdf"`,
            },
        });
    } catch (e) {
        console.error("[resume-pdf api] failed", e);
        return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
    }
}
