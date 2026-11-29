import type { Metadata } from "next";
import Masonry from "@/components/ui/masonry";
import { createPageMetadata } from "@/lib/site";
import { getGallerySections } from "@/lib/db-content";

export const metadata: Metadata = createPageMetadata({
    title: "Gallery",
    description: "A curated gallery of selected works.",
    path: "/gallery",
});

export const instant = false;

export default async function GalleryPage() {
    const sections = await getGallerySections();

    return (
        <main className="min-h-dvh bg-background px-6 py-24 text-foreground md:px-10">
            <div className="mx-auto max-w-7xl">
                {sections.length === 0 ? (
                    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                        <p className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/55">Gallery</p>
                        <h1 className="mt-4 font-monument text-[clamp(2rem,6vw,4.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-foreground">
                            Nothing here yet
                        </h1>
                        <p className="mt-4 max-w-md text-sm leading-relaxed text-foreground/60">
                            Gallery sections and items will appear here once they’re added in the admin.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="mb-10">
                            <p className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/55">Gallery</p>
                        </div>
                        {sections.map((section) => (
                            <section key={section.id} className="mb-16 last:mb-0">
                                <h2 className="mb-6 font-monument text-[clamp(1.5rem,4vw,3rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em]">
                                    {section.name}
                                </h2>
                                <Masonry
                                    items={section.items.map((r) => ({
                                        id: r.id,
                                        img: r.imageUrl,
                                        title: r.title || undefined,
                                        description: r.subtitle || undefined,
                                        awardWinning: r.awardWinning,
                                        awardTopText: r.awardTopText || undefined,
                                        awardSublabel: r.awardSublabel || undefined,
                                        awardLabel: r.awardLabel || undefined,
                                        awardYear: r.awardYear || undefined,
                                    }))}
                                    columns="auto"
                                    columnWidth={280}
                                    gap={16}
                                    radius={8}
                                    hoverEffect="zoom"
                                    captions="hover"
                                    lightbox
                                />
                            </section>
                        ))}
                    </>
                )}
            </div>
        </main>
    );
}
