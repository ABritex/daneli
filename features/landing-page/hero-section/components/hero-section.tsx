"use client";

import { siteConfig } from "@/lib/site";
import { ChevronsDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { EXIT_BAND, HERO_MARKER_VH, STAGE_VH, VIGNETTE } from "../config/config";
import { ReelsVideo } from "./reels-video";
import { ReelsOverlay } from "./reels-overlay";
import dynamic from "next/dynamic";

const HeroScene = dynamic(() => import("../hooks/use-hero-scene").then((mod) => mod.HeroScene), { ssr: false });

/* once the loader is done the hero word blurs, shrinks and greys out all at the same time */
const HERO_BLUR_PX = 8;
const HERO_SCALE = 0.78; /* smaller = more shrink */
const HERO_GREY = 35; /* % of the foreground colour left */
const HERO_SETTLE_MS = 1400;

export function HeroSection({ art, artMobile, reelVideoUrl, reelNotes }: { art: string[]; artMobile: string[]; reelVideoUrl?: string; reelNotes?: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const heroOverlayRef = useRef<HTMLDivElement>(null);
    const heroMetaRef = useRef<HTMLDivElement>(null);
    const reelsHeadingRef = useRef<HTMLDivElement>(null);
    const reelsMetaRef = useRef<HTMLDivElement>(null);
    const reelsVideoRef = useRef<HTMLDivElement>(null);
    const vignetteRef = useRef<HTMLDivElement>(null);
    const exitRef = useRef<HTMLDivElement>(null);
    const [loaded, setLoaded] = useState(false);
    const [prepareScene, setPrepareScene] = useState(false);

    useEffect(() => {
        const prepare = () => setPrepareScene(true);
        const check = () => {
            const state = document.documentElement.dataset.loader;
            if (document.documentElement.dataset.introPlaying === "true") prepare();
            if (state === "done" || state === "skip") setLoaded(true);
        };
        check();
        window.addEventListener("daneli-intro-playing", prepare, { once: true });
        window.addEventListener("daneli-loader-done", check);
        return () => {
            window.removeEventListener("daneli-intro-playing", prepare);
            window.removeEventListener("daneli-loader-done", check);
        };
    }, []);

    const scene = {
        canvasRef,
        stageRef,
        wrapperRef,
        heroOverlayRef,
        heroMetaRef,
        reelsHeadingRef,
        reelsMetaRef,
        reelsVideoRef,
        vignetteRef,
        exitRef,
        art,
        artMobile,
    };

    return (
        <div ref={wrapperRef} className="relative" data-hero-stage style={{ height: `${STAGE_VH}vh` }}>
            {(prepareScene || loaded) && <HeroScene {...scene} />}
            <div ref={stageRef} className="sticky top-0 h-screen overflow-hidden">
                <div ref={heroOverlayRef} className="pointer-events-none relative z-0 flex h-full items-center justify-center px-6 text-center will-change-[transform,opacity]">
                    <div
                        aria-hidden="true"
                        className="font-monument text-[clamp(2.6rem,14vw,17rem)] font-extrabold uppercase leading-none"
                        style={{
                            filter: `blur(${loaded ? HERO_BLUR_PX : 0}px)`,
                            transform: `scale(${loaded ? HERO_SCALE : 1})`,
                            color: loaded ? `color-mix(in srgb, var(--foreground) ${HERO_GREY}%, transparent)` : "var(--foreground)",
                            transition: `filter ${HERO_SETTLE_MS}ms cubic-bezier(.22,1,.36,1), transform ${HERO_SETTLE_MS}ms cubic-bezier(.22,1,.36,1), color ${HERO_SETTLE_MS}ms ease`,
                        }}
                    >
                        WELCOME
                    </div>
                </div>
                <canvas ref={canvasRef} className="absolute inset-0 z-[1] block h-full w-full" aria-hidden="true" />
                <div
                    className="pointer-events-none absolute inset-0 z-[4]"
                    style={{
                        background: "linear-gradient(to bottom, var(--background) 0%, transparent 22%, transparent 78%, var(--background) 100%)",
                    }}
                    aria-hidden="true"
                />
                <div ref={vignetteRef} className="pointer-events-none absolute inset-0 z-[5]" style={{ background: VIGNETTE, opacity: 0, willChange: "opacity" }} aria-hidden="true" />
                {/* exit dissolve: a soft-edged slab that sits just below the stage and rises with transform */}
                <div
                    ref={exitRef}
                    className="pointer-events-none absolute inset-x-0 z-[5]"
                    style={{
                        top: "100%",
                        height: `${(1 + EXIT_BAND) * 100}%`,
                        background: `linear-gradient(to bottom, transparent 0%, var(--background) ${((EXIT_BAND / (1 + EXIT_BAND)) * 100).toFixed(3)}%)`,
                        willChange: "transform",
                    }}
                    aria-hidden="true"
                />

                <ReelsVideo frameRef={reelsVideoRef} url={reelVideoUrl} />

                <div
                    ref={heroMetaRef}
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 px-5 pb-6 font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/50 md:px-12"
                >
                    <h1 id="hero-heading" className="max-w-[48%] leading-relaxed tracking-[0.12em] text-foreground/80">
                        {siteConfig.name} · {siteConfig.creator} <span className="block">3D Motion, Film &amp; VFX</span>
                    </h1>
                    <span className="inline-flex items-center gap-2 text-right text-[10px] tracking-[0.16em] sm:text-sm">
                        Scroll more to explore
                        <ChevronsDown className="size-5 sm:size-6 animate-scroll-v" aria-hidden="true" />
                    </span>
                </div>

                <ReelsOverlay copy={reelNotes} />
            </div>

            {/* two semantic sections share the pinned stage; the split marks where
          the spiral hands off to the drift wall */}
            <section id="hero" aria-labelledby="hero-heading" className="pointer-events-none absolute inset-x-0 top-0" style={{ height: `${HERO_MARKER_VH}vh` }} />
            <section id="reels" aria-labelledby="reels-heading" className="pointer-events-none absolute inset-x-0 bottom-0" style={{ top: `${HERO_MARKER_VH}vh` }} />
        </div>
    );
}
