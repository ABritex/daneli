import { NextResponse } from "next/server";
import type { ResumeData } from "@/features/resume-page/lib/resume-pdf";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { fetchImageAsDataUrl } from "@/lib/safe-image-fetch";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });
const MAX_BODY = 256_000;

export async function POST(req: Request) {
    try {
        const limit = limiter.check(clientIp(req));
        if (!limit.ok) {
            return NextResponse.json(
                { error: "Too many requests. Please try again later." },
                { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
            );
        }

        const declared = Number(req.headers.get("content-length") ?? 0);
        if (declared > MAX_BODY) {
            return NextResponse.json({ error: "Resume data is too large." }, { status: 413 });
        }

        const raw = await req.text().catch(() => "");
        if (raw.length > MAX_BODY) {
            return NextResponse.json({ error: "Resume data is too large." }, { status: 413 });
        }

        let body: { resume?: ResumeData } | null = null;
        try {
            body = JSON.parse(raw) as { resume?: ResumeData };
        } catch {
            return NextResponse.json({ error: "Invalid resume data" }, { status: 400 });
        }

        const resume = body?.resume;
        if (!resume || typeof resume !== "object" || !resume.profile || typeof resume.profile !== "object") {
            return NextResponse.json({ error: "Invalid resume data" }, { status: 400 });
        }

        const photoUrl = typeof resume.profile.photoUrl === "string" ? resume.profile.photoUrl.trim() : "";
        const photoDataUrl = photoUrl && /^https?:\/\//i.test(photoUrl) ? await fetchImageAsDataUrl(photoUrl, req.url) : null;

        const { createResumeElement } = await import("@/features/resume-page/lib/resume-pdf");
        const { pdf } = await import("@react-pdf/renderer");
        const doc = await createResumeElement(resume, photoDataUrl);
        const blob = await pdf(doc).toBlob();
        const arrayBuffer = await blob.arrayBuffer();

        const name = (resume.profile.name || "Resume")
            .replace(/[^\w\s-]/g, "")
            .trim()
            .replace(/\s+/g, "_");
        return new NextResponse(arrayBuffer, {
            status: 200,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${name}_Resume.pdf"`,
                "Cache-Control": "no-store",
            },
        });
    } catch (e) {
        console.error("[resume-pdf api] failed", e);
        return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
    }
}
