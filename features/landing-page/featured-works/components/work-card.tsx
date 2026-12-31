"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { useInView } from "motion/react";
import { getPlayableVideo, getWorkPoster, getWorkSlug, type WorkPreview } from "@/features/works";
import { TagList } from "@/components/ui/tag-list";

const TextAnimate = lazy(() => import("@/components/effects/text-animate").then((mod) => ({ default: mod.TextAnimate })));

type WorkCardProps = {
    work: WorkPreview;
    onOpen: (event: React.MouseEvent, work: WorkPreview) => void;
};

export function WorkCard({ work, onOpen }: WorkCardProps) {
    const cardRef = useRef<HTMLElement>(null);
    const near = useInView(cardRef, { once: true, margin: "900px 0px" });
    const renderText = (text: string) =>
        near ? (
            <Suspense fallback={text}>
                <TextAnimate as="span">{text}</TextAnimate>
            </Suspense>
        ) : (
            text
        );
    const w = work;
    const [mediaFailed, setMediaFailed] = useState(false);
    const poster = getWorkPoster(w);
    const videoSrc = getPlayableVideo(w);
    return (
        <article
            ref={cardRef}
            data-work
            data-work-card={getWorkSlug(w)}
            data-poster={poster ?? ""}
            data-video={videoSrc}
            className="relative group cursor-pointer md:max-w-[30rem] lg:max-w-none"
            onClick={(e) => onOpen(e, w)}
        >
            <div data-media className="relative aspect-[3/2] w-full overflow-hidden rounded-[14px] bg-background">
                {/* src is attached lazily once the card is near the viewport */}
                {mediaFailed ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#111] font-screener text-[10px] uppercase tracking-[0.28em] text-foreground/45">Media unavailable</div>
                ) : videoSrc ? (
                    <video
                        data-src={videoSrc}
                        poster={poster}
                        crossOrigin="anonymous"
                        muted
                        loop
                        playsInline
                        preload="none"
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={(e) => {
                            const v = e.currentTarget;
                            console.warn("[WorkCard] video failed", { work: w.name, src: v.currentSrc || v.dataset.src, code: v.error?.code });
                            if (v.crossOrigin) {
                                v.crossOrigin = null;
                                v.removeAttribute("crossorigin");
                                v.load();
                                v.play().catch(() => {});
                                return;
                            }
                            setMediaFailed(true);
                        }}
                    />
                ) : poster ? (
                    // eslint-disable-next-line @next/next/no-img-element -- poster-only card; canvas uses video elements
                    <img
                        src={poster}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={(e) => {
                            const img = e.currentTarget;
                            console.warn("[WorkCard] image failed", { work: w.name, src: img.currentSrc || poster });
                            if (img.crossOrigin) {
                                img.crossOrigin = null;
                                img.removeAttribute("crossorigin");
                                img.src = poster;
                                return;
                            }
                            setMediaFailed(true);
                        }}
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#111] font-screener text-[10px] uppercase tracking-[0.28em] text-foreground/45">No media</div>
                )}
            </div>
            <TagList
                data-meta=""
                className="mt-4 flex flex-wrap items-start gap-x-2 gap-y-1 text-left text-[10px] font-bold uppercase tracking-[0.28em] sm:text-xs sm:tracking-[0.5em]"
                tags={w.tags}
                renderTag={renderText}
            />
            <h3 className="mt-2 overflow-hidden py-1">
                <a href={w.href ?? "#"} className="group/title inline-flex w-fit items-center">
                    <span data-title className={`flex items-start text-2xl font-extrabold tracking-[-0.02em] text-foreground md:text-3xl`}>
                        <span
                            aria-hidden="true"
                            className="inline-block w-0 -translate-x-3 overflow-hidden whitespace-nowrap opacity-0 transition-[width,transform,opacity,margin] duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover/title:mr-3 group-hover/title:w-[1em] group-hover/title:translate-x-0 group-hover/title:opacity-100 group-focus-visible/title:mr-3 group-focus-visible/title:w-[1em] group-focus-visible/title:translate-x-0 group-focus-visible/title:opacity-100"
                        >
                            ←
                        </span>
                        {renderText(w.name)}
                    </span>
                </a>
            </h3>
        </article>
    );
}
