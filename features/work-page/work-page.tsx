"use client";

import { youtubeThumbnail } from "@/lib/youtube-thumbnail";
import { useEffect, useMemo, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { GalleryMedia } from "./components/gallery-media";
import { getWorkPoster, getWorkSlug, getWorkVideo, proxyWork, works as staticWorks, useWorkTransition, PAGE_BG, FADE_ATTR, type Work } from "@/features/works";
import { TagList } from "@/components/ui/tag-list";
import { workRights } from "@/lib/licensing";
import { SpiralLoader } from "./components/spiral-loader";
import { UrlBar, UrlPanel } from "./components/url-panel";
import { useOverscrollProgress } from "./hooks/use-overscroll-progress";
import { ScrollScrubber } from "./components/scroll-scrubber";
import { usePopOnScroll } from "./hooks/use-pop-on-scroll";
import { useRevealOnScroll } from "./hooks/use-reveal-on-scroll";
import { useSmoothHorizontalScroll } from "./hooks/use-smooth-horizontal-scroll";

export function WorkPage({ work: rawWork, allWorks: rawAllWorks }: { work?: Work; allWorks?: Work[] }) {
    const resolved = useMemo(() => (rawWork ? proxyWork(rawWork) : undefined), [rawWork]);
    const allWorks = useMemo(() => rawAllWorks?.map(proxyWork), [rawAllWorks]);
    const [playingVideo, setPlayingVideo] = useState(false);

    const rootRef = useRef<HTMLElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const footRef = useRef<HTMLAnchorElement>(null);
    const spiralRef = useRef<SVGPathElement>(null);
    const spiralSvgRef = useRef<SVGSVGElement>(null);
    const hintRef = useRef<HTMLSpanElement>(null);
    const { close, next: goNext } = useWorkTransition();

    const navWorks = allWorks && allWorks.length ? allWorks : staticWorks;
    const currentSlug = resolved ? getWorkSlug(resolved) : "";
    const idx = currentSlug ? navWorks.findIndex((w) => getWorkSlug(w) === currentSlug) : -1;
    let nextWork: Work | undefined;
    if (navWorks.length > 1) {
        const start = idx >= 0 ? (idx + 1) % navWorks.length : 0;
        for (let i = 0; i < navWorks.length; i++) {
            const candidate = navWorks[(start + i) % navWorks.length];
            if (getWorkSlug(candidate) !== currentSlug) {
                nextWork = candidate;
                break;
            }
        }
    }
    const hasNext = !!nextWork;

    const nextRef = useRef(nextWork);
    const goNextRef = useRef(goNext);
    const openNextRef = useRef<() => void>(() => {});

    const openNext = () => {
        const nw = nextRef.current;
        const foot = footRef.current;
        if (!nw?.href || !foot || !resolved) return;
        if (getWorkSlug(nw) === getWorkSlug(resolved)) return;
        goNextRef.current(nw.href, { slug: getWorkSlug(nw), poster: nw.media, video: getWorkVideo(nw) }, foot);
    };

    useEffect(() => {
        nextRef.current = hasNext ? nextWork : undefined;
        goNextRef.current = goNext;
        openNextRef.current = openNext;
    });

    useGSAP(
        () => {
            if (!resolved) return;
            gsap.fromTo(`[${FADE_ATTR}]`, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.07, delay: 0.3 });
        },
        { scope: rootRef, dependencies: [resolved] },
    );

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [close]);

    useRevealOnScroll(trackRef, !!resolved);
    const pop = usePopOnScroll(trackRef, !!resolved);
    const overscroll = useOverscrollProgress({
        trackRef,
        spiralRef,
        spiralSvgRef,
        hintRef,
        enabled: hasNext,
        resetKey: resolved?.id,
        onNext: () => openNextRef.current(),
    });
    useSmoothHorizontalScroll({
        trackRef,
        enabled: !!resolved,
        hasNext,
        pop,
        overscroll,
    });

    if (!resolved) {
        return (
            <main className="min-h-dvh p-8 text-foreground" style={{ background: PAGE_BG }}>
                <h1 className="font-monument text-4xl font-extrabold uppercase">Project not found</h1>
            </main>
        );
    }

    const roles = resolved.role
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
    const nextWords = (nextWork?.name ?? "").split(" ");

    return (
        <main ref={rootRef} className="h-dvh overflow-hidden text-foreground" style={{ background: PAGE_BG }}>
            <div
                ref={trackRef}
                data-lenis-prevent
                className="flex h-full flex-col overflow-y-auto overflow-x-hidden overscroll-contain md:flex-row md:overflow-x-auto md:overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {/* intro panel */}
                <section className="flex w-full shrink-0 flex-col justify-center px-6 pb-12 pt-32 md:h-full md:w-[min(94vw,1000px)] md:px-12 md:py-0 lg:px-16">
                    <TagList
                        {...{ [FADE_ATTR]: "" }}
                        className="mb-6 flex flex-wrap items-center gap-2 font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/55"
                        tags={resolved.tags}
                        separatorClassName="text-foreground/35"
                    />

                    <h1
                        {...{ [FADE_ATTR]: "" }}
                        className="work-detail-title display-heading max-w-full"
                        // sized so the longest word fits the intro panel; Monument is very wide
                        style={{ fontSize: "clamp(1.6rem, 4.6vw, 4.6rem)", overflowWrap: "break-word" }}
                    >
                        {resolved.name}
                    </h1>

                    <div className="mt-8 flex flex-col gap-8 md:mt-10 md:flex-row md:gap-14">
                        <p {...{ [FADE_ATTR]: "" }} className="max-w-[26rem] text-sm leading-relaxed text-foreground/65">
                            {resolved.description}
                        </p>

                        <div {...{ [FADE_ATTR]: "" }} className="min-w-[9rem] text-xs leading-[1.9]">
                            <p className="mb-2 font-screener text-[10px] uppercase tracking-[0.28em] text-[#ff5a4a]">Services</p>
                            <ul className="text-foreground/70">
                                {roles.map((r) => (
                                    <li key={r}>{r}</li>
                                ))}
                            </ul>
                            <p className="mb-1 mt-5 font-screener text-[10px] uppercase tracking-[0.28em] text-[#ff5a4a]">Client / Year</p>
                            <p className="text-foreground/70">
                                {resolved.client}, {resolved.year}
                            </p>
                        </div>
                    </div>

                    <p {...{ [FADE_ATTR]: "" }} className="mt-8 max-w-[26rem] border-t border-foreground/10 pt-4 font-mono text-[10px] uppercase leading-[1.7] tracking-[0.16em] text-foreground/45">
                        {workRights.notice(resolved.year, resolved.ownership, resolved.licenseNote)}{" "}
                        <a href="/contact" className="underline underline-offset-4 hover:text-foreground">
                            Rights enquiries
                        </a>
                    </p>
                </section>

                {/* cover panel */}
                <section className="flex shrink-0 items-center px-4 py-3 md:h-full md:px-6 md:py-0">
                    <div data-pop="" className="relative w-full will-change-transform">
                        <div
                            {...{ [FADE_ATTR]: "" }}
                            className="relative w-full md:w-[min(86vw,calc(62vh*1.6))] aspect-[16/9] overflow-hidden bg-[#111]"
                            style={{ borderRadius: 6, filter: "blur(var(--mb, 0px))" }}
                        >
                            <GalleryMedia
                                src={resolved.media || "/media-placeholder.svg"}
                                poster={getWorkPoster(resolved)}
                                alt={resolved.mediaCaption || resolved.name}
                                autoPlay
                                loading="eager"
                                fetchPriority="high"
                                className="absolute inset-0 h-full w-full object-cover"
                            />
                        </div>
                        {resolved.mediaCaption ? (
                            <p {...{ [FADE_ATTR]: "" }} className="absolute left-0 top-full mt-2 font-screener text-[10px] uppercase tracking-[0.24em] text-foreground/60">
                                {resolved.mediaCaption}
                            </p>
                        ) : null}
                    </div>
                </section>
                {/* video panel (YouTube or direct).
                    the video is centred exactly like every other panel; the title sits above it and the caption + url below it
                    (absolute on desktop, so they never push the video off-centre) */}
                {resolved.video ? (
                    <section className="relative flex shrink-0 items-center px-4 py-3 md:h-full md:px-12 md:py-0">
                        {/* full-height white, same colour as the "next project" footer */}
                        <div aria-hidden="true" className="absolute inset-0 bg-[#e9e8e3]" />
                        <div data-pop="" className="relative z-10 w-full will-change-transform">
                            {resolved.urlTitle?.trim() ? (
                                <p
                                    {...{ [FADE_ATTR]: "" }}
                                    className="mb-3 max-w-[min(86vw,calc(62vh*1.6))] text-xl font-extrabold leading-tight tracking-[-0.02em] text-background md:absolute md:bottom-full md:left-0 md:mb-5 md:text-3xl"
                                >
                                    {resolved.urlTitle.trim()}
                                </p>
                            ) : null}
                            <div
                                {...{ [FADE_ATTR]: "" }}
                                className="relative w-full md:w-[min(86vw,calc(62vh*1.6))] aspect-[16/9] overflow-hidden bg-[#111]"
                                style={{ borderRadius: 6, filter: "blur(var(--mb, 0px))" }}
                            >
                                {(() => {
                                    const v = resolved.video || "";
                                    const ytMatch = v.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/))([\w-]{6,})/);
                                    if (ytMatch) {
                                        if (playingVideo) {
                                            return (
                                                <iframe
                                                    className="absolute inset-0 h-full w-full"
                                                    src={`https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0&modestbranding=1&playsinline=1&autoplay=1`}
                                                    title={`${resolved.name} video`}
                                                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                                    allowFullScreen
                                                />
                                            );
                                        }
                                        return (
                                            <button
                                                type="button"
                                                onClick={() => setPlayingVideo(true)}
                                                aria-label="Play video on YouTube"
                                                title="Play video on YouTube"
                                                className="group absolute inset-0 h-full w-full cursor-pointer"
                                            >
                                                <img
                                                    src={youtubeThumbnail(ytMatch[1])}
                                                    alt=""
                                                    className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                                                />
                                                <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/40 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                                                    <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6 fill-white" aria-hidden="true">
                                                        <path d="M8 5v14l11-7z" />
                                                    </svg>
                                                </span>
                                            </button>
                                        );
                                    }
                                    return <video src={v} poster={getWorkPoster(resolved)} controls playsInline className="absolute inset-0 h-full w-full object-cover" />;
                                })()}
                            </div>
                            {resolved.urlCaption?.trim() || resolved.url ? (
                                <div className="mt-3 md:absolute md:left-0 md:top-full md:w-full">
                                    {resolved.urlCaption?.trim() ? (
                                        <p {...{ [FADE_ATTR]: "" }} className="max-w-[min(86vw,calc(62vh*1.6))] text-sm leading-relaxed text-background/70 md:text-base">
                                            {resolved.urlCaption.trim()}
                                        </p>
                                    ) : null}
                                    {resolved.url ? <UrlBar url={resolved.url} /> : null}
                                </div>
                            ) : null}
                        </div>
                    </section>
                ) : null}

                {/* live / output url panel (only when the client adds a url) */}
                {resolved.url && !resolved.video ? <UrlPanel url={resolved.url} title={resolved.urlTitle} caption={resolved.urlCaption} /> : null}

                {/* gallery panels */}
                {resolved.gallery.map((item, i) => (
                    <section key={`${item.url}-${i}`} className="flex shrink-0 items-center px-4 py-3 md:h-full md:px-6 md:py-0">
                        <div data-pop="" className="relative w-full will-change-transform">
                            <div
                                {...{ [FADE_ATTR]: "" }}
                                className="relative w-full md:w-[min(86vw,calc(62vh*1.6))] aspect-[16/9] overflow-hidden bg-[#111]"
                                style={{ borderRadius: 6, filter: "blur(var(--mb, 0px))" }}
                            >
                                <GalleryMedia src={item.url} alt={item.caption || `${resolved.name} – production still ${i + 1}`} autoPlay loading="lazy" fetchPriority="low" />
                            </div>
                            {item.caption ? (
                                <p {...{ [FADE_ATTR]: "" }} className="absolute left-0 top-full mt-2 font-screener text-[10px] uppercase tracking-[0.24em] text-foreground/60">
                                    {item.caption}
                                </p>
                            ) : null}
                        </div>
                    </section>
                ))}

                {/* next work: the last panel, flush with the end of the track */}
                {hasNext && nextWork && (
                    <section className="relative z-10 mt-3 flex h-[72dvh] w-full shrink-0 md:mt-0 md:h-full md:w-[min(88vw,640px)]">
                        <a
                            ref={footRef}
                            href={nextWork.href}
                            aria-label={`Next project: ${nextWork.name}`}
                            {...{ [FADE_ATTR]: "" }}
                            onClick={(event) => {
                                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                                event.preventDefault();
                                openNext();
                            }}
                            className="group relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#e9e8e3] p-6 text-left text-background md:p-10"
                        >
                            <div className="flex items-start justify-between font-screener text-[10px] uppercase tracking-[0.32em] text-background/55">
                                <span data-reveal data-i="0">
                                    Next project
                                </span>
                                <span data-reveal data-i="1">
                                    {String(((idx + 1) % navWorks.length) + 1).padStart(2, "0")} / {String(navWorks.length).padStart(2, "0")}
                                </span>
                            </div>

                            <div>
                                <TagList
                                    as="p"
                                    data-reveal=""
                                    data-i="1"
                                    className="mb-5 flex flex-wrap gap-2 font-screener text-[10px] uppercase tracking-[0.32em] text-background/45"
                                    tags={nextWork.tags}
                                    itemClassName=""
                                    separatorClassName="mr-2"
                                />
                                <h2 className="display-heading text-[clamp(1.8rem,4vw,3.4rem)] text-background/30 transition-colors duration-500 group-hover:text-background">
                                    {nextWords.map((w, i) => (
                                        <span key={i} data-reveal-word data-i={i} className="mr-[0.25em] inline-block overflow-hidden align-top">
                                            <span className="inline-block">{w}</span>{" "}
                                        </span>
                                    ))}
                                </h2>
                            </div>

                            <div className="flex items-end justify-between">
                                <span ref={hintRef} className="max-w-[12rem] font-screener text-[10px] uppercase leading-relaxed tracking-[0.28em] text-background/60" style={{ opacity: 0.5 }}>
                                    Keep scrolling
                                    <br />
                                    to continue
                                </span>
                                <SpiralLoader spiralRef={spiralRef} spiralSvgRef={spiralSvgRef} />
                            </div>
                        </a>
                    </section>
                )}
            </div>

            {/* floating back button + scroll scrubber */}
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[80] flex flex-col items-center gap-2">
                <button
                    type="button"
                    {...{ [FADE_ATTR]: "" }}
                    onClick={close}
                    className="pointer-events-auto inline-flex items-center gap-3 rounded-full border border-foreground/40 bg-background/80 px-6 py-3 font-screener text-[10px] uppercase tracking-[0.28em] text-foreground backdrop-blur-md transition-colors duration-300 hover:bg-foreground hover:text-background"
                >
                    <span aria-hidden="true">←</span>
                    Back
                </button>
                <div className="hidden md:flex">
                    <ScrollScrubber trackRef={trackRef} />
                </div>
            </div>
        </main>
    );
}

export default WorkPage;
