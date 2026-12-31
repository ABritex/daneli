import { NextResponse } from "next/server";
import { getResumeData } from "@/lib/db-content";
import { clientIp, createRateLimiter, crossSite } from "@/lib/rate-limit";
import { fetchImageAsDataUrl } from "@/lib/safe-image-fetch";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5, total: 60 });

export async function POST(req: Request) {
    if (process.env.DISABLE_PDF === "1") return NextResponse.json({ error: "Temporarily unavailable." }, { status: 503 });
    if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    try {
        const limit = limiter.check(clientIp(req));
        if (!limit.ok) {
            return NextResponse.json(
                { error: "Too many requests. Please try again later." },
                { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
            );
        }

        // Use only the public read model, even when an older client posts a payload.
        const resume = await getResumeData();
        if (!resume.profile.name && !resume.experiences.length && !resume.education.length) {
            return NextResponse.json({ error: "Resume unavailable." }, { status: 503 });
        }
        const photoDataUrl = await fetchImageAsDataUrl(resume.profile.photoUrl);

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
    } catch {
        console.error("[resume-pdf api] failed");
        return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
    }
}
