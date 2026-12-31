import { PageSchema } from "@/components/seo/page-schema";
import type { Metadata } from "next";
import { GalleryPage } from "@/features/gallery-page";
import { createPageMetadata } from "@/lib/site";
import { getGallerySections } from "@/lib/db-content";

export const metadata: Metadata = createPageMetadata({
    title: "3D Art, Digital Painting & Photography Gallery",
    description: "Browse digital paintings, 3D renders, photography, videography and graphic design by Elijah Daniel V. Reyes, the artist behind DanEli.",
    path: "/gallery",
});

export const instant = false;

export default async function Page() {
    const sections = await getGallerySections();
    return (
        <>
            <PageSchema path="/gallery" name="Gallery" type="CollectionPage" />
            <GalleryPage sections={sections} />
        </>
    );
}
