import type { Metadata } from "next";
import { GalleryPage } from "@/features/gallery-page";
import { createPageMetadata } from "@/lib/site";
import { getGallerySections } from "@/lib/db-content";

export const metadata: Metadata = createPageMetadata({
    title: "Gallery",
    description: "A curated gallery of selected works.",
    path: "/gallery",
});

export const instant = false;

export default async function Page() {
    const sections = await getGallerySections();
    return <GalleryPage sections={sections} />;
}
