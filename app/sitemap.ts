import type { MetadataRoute } from "next";
import { getWorks } from "@/lib/db-content";
import { absoluteUrl } from "@/lib/site";
import { getWorkSlug } from "@/features/works/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const works = await getWorks();
    const pages = ["/", "/gallery", "/contact", "/resume"].map((path) => ({ url: absoluteUrl(path) }));
    const seen = new Set<string>();
    const projects = works.flatMap((work) => {
        const slug = getWorkSlug(work);
        if (!slug || seen.has(slug)) return [];
        seen.add(slug);
        return [{ url: absoluteUrl(`/work/${slug}`), lastModified: work.updatedAt }];
    });

    return [...pages, ...projects];
}
