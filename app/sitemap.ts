import type { MetadataRoute } from "next";
import { getWorks } from "@/lib/db-content";
import { absoluteUrl } from "@/lib/site";
import { getWorkSlug } from "@/features/works/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const works = await getWorks();
    const pages = ["/", "/gallery", "/contact", "/resume"].map((path) => ({ url: absoluteUrl(path) }));
    const projects = works.flatMap((work) => {
        const slug = getWorkSlug(work);
        return slug ? [{ url: absoluteUrl(`/work/${slug}`), lastModified: work.updatedAt }] : [];
    });

    return [...pages, ...projects];
}
