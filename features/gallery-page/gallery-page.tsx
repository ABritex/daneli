import Link from "next/link";
import { cacheLife } from "next/cache";
import Masonry from "@/components/ui/masonry";
import type { GallerySectionRow } from "@/lib/db-content";
import { workRights } from "@/lib/licensing";

type GalleryPageProps = {
    sections: GallerySectionRow[];
};

export async function GalleryPage({ sections }: GalleryPageProps) {
    "use cache";
    cacheLife("hours");

    return (
        <main className="min-h-dvh bg-background px-6 pb-24 pt-32 text-foreground md:px-10 md:pt-40">
            <div className="mx-auto max-w-7xl">
                {sections.length === 0 ? (
                    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                        <p className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/55">Gallery</p>
                        <h1 className="mt-4 font-monument text-[clamp(2rem,6vw,4.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-foreground">Nothing here yet</h1>
                        <p className="mt-4 max-w-md text-sm leading-relaxed text-foreground/60">Gallery sections and items will appear here once they’re added in the admin.</p>
                    </div>
                ) : (
                    <>
                        <h1 className="mb-10 font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/55">Gallery</h1>
                        {sections.map((section) => (
                            <section key={section.id} className="mb-16 last:mb-0">
                                <h2 className="mb-6 font-monument text-[clamp(1.5rem,4vw,3rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em]">{section.name}</h2>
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
                        <p className="mt-4 border-t border-foreground/10 pt-6 font-mono text-[10px] uppercase leading-[1.7] tracking-[0.16em] text-foreground/45">
                            {workRights.collectionNotice()}{" "}
                            <Link href="/contact" className="underline underline-offset-4 hover:text-foreground">Request permission to reuse artwork</Link>
                        </p>
                    </>
                )}
            </div>
        </main>
    );
}
