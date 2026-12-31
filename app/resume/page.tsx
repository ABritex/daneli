import { PageSchema } from "@/components/seo/page-schema";
import type { Metadata } from "next";
import { ResumePage } from "@/features/resume-page";
import { getResumeData } from "@/lib/db-content";
import { createPageMetadata } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
    title: "Elijah Daniel Reyes – Creative Generalist Resume",
    description: "Explore Elijah Daniel V. Reyes’s experience in videography, editing and 3D production, along with his education, creative tools and selected projects.",
    path: "/resume",
});

export const instant = false;

export default async function Page() {
    const resume = await getResumeData();
    return (
        <>
            <PageSchema path="/resume" name="Resume" type="WebPage" />
            <ResumePage resume={resume} />
        </>
    );
}
