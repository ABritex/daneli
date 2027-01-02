import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageSchema } from "@/components/seo/page-schema";
import { projectSummary } from "@/lib/project-summaries";
import { getWorkPoster, getWorkSlug, proxyMedia, type Work } from "@/features/works";
import { WorkPage } from "@/features/work-page";
import { getWorkBySlug, getWorks } from "@/lib/db-content";
import { workRights } from "@/lib/licensing";
import { absoluteUrl, createPageMetadata, siteConfig } from "@/lib/site";

// needs the param resolved before nav finishes for the morph
export const instant = false;

export async function generateStaticParams() {
    const works = await getWorks();
    const params = Array.from(new Set(works.map(getWorkSlug).filter(Boolean)), (slug) => ({ slug }));
    if (params.length > 0) return params;
    // Fallback so Cache Components build validation passes when DB has no works yet
    return [{ slug: "placeholder" }];
}

function previewImage(work: Work) {
    const still = getWorkPoster(work) ?? work.gallery.find(({ url, caption }) => /\.(webp|png|jpe?g)(?:\?|$)/i.test(url) && !/reference|inspiration/i.test(caption))?.url;
    return still ? proxyMedia(still) : siteConfig.ogImage;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const work = await getWorkBySlug(slug);

    if (!work) {
        return {
            title: "Work Not Found",
            robots: { index: false, follow: false },
        };
    }

    return createPageMetadata({
        title: work.name.length > 34 || !work.tags[0] ? work.name : `${work.name} – ${work.tags[0]}`,
        description: projectSummary(slug, work),
        path: `/work/${slug}`,
        image: previewImage(work),
        imageAlt: work.name,
    });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    if (slug === "placeholder") notFound();
    const [work, allWorks] = await Promise.all([getWorkBySlug(slug), getWorks()]);
    if (!work) notFound();
    const path = `/work/${slug}`;
    const description = work.description.trim() || projectSummary(slug, work);
    const holder = workRights.holder(work.ownership, work.licenseNote);
    const jsonLd = {
        "@id": absoluteUrl(`${path}#work`),
        "@type": "CreativeWork",
        name: work.name,
        description,
        image: absoluteUrl(previewImage(work)),
        url: absoluteUrl(path),
        keywords: work.tags,
        author: {
            "@id": absoluteUrl("/#person"),
            "@type": "Person",
            name: siteConfig.creator,
        },
        copyrightHolder: holder ? { "@id": absoluteUrl("/#person"), "@type": "Person", name: holder } : undefined,
        acquireLicensePage: absoluteUrl("/contact"),
        copyrightNotice: workRights.notice(work.year, work.ownership, work.licenseNote),
    };

    return (
        <>
            <span hidden data-public-work={slug} />
            <PageSchema path={path} name={work.name} mainEntity={jsonLd} />
            <WorkPage work={{ ...work, description }} allWorks={allWorks} />
        </>
    );
}
