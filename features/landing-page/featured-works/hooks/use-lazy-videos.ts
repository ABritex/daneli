import { useEffect, type RefObject } from "react";
import { MQ_DESKTOP_768, mediaMatches } from "@/lib/media";
import { WORK_OVERLAY_ATTR, WORK_RESTORED_EVENT } from "@/features/works/constants";
import { onLoaderReady } from "../lib/on-loader-ready";

const RETRY_MS = 600;

const hasSrc = (v: HTMLVideoElement) => !!v.getAttribute("src");

function ensureSrc(v: HTMLVideoElement) {
    if (!hasSrc(v) && v.dataset.src) {
        v.crossOrigin = "anonymous";
        v.src = v.dataset.src;
        v.load();
    }
}

function tryPlay(v: HTMLVideoElement) {
    // React sets `muted` as a property, never as an attribute, and autoplay depends on it
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    if (!v.paused && !v.ended) return;
    v.play().catch(() => {}); // rejected here is retried by the interval below
}

function unload(v: HTMLVideoElement) {
    v.pause();
    v.removeAttribute("src");
    v.load(); // releases the decoder + buffers
}

// this hook is the ONLY thing that loads, plays, pauses and unloads the card videos.
// (the render loop no longer calls play(), so the two can't fight each other)
export function useLazyVideos(rootRef: RefObject<HTMLElement | null>, key?: string) {
    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const mobile = !mediaMatches(MQ_DESKTOP_768);
        const wanted = new Set<HTMLVideoElement>(); // videos that should be playing right now

        let playIO: IntersectionObserver | null = null;
        let unloadIO: IntersectionObserver | null = null;
        let timer = 0;
        const listeners = new AbortController();

        const resume = () => {
            if (document.hidden) return;
            wanted.forEach((v) => {
                ensureSrc(v);
                tryPlay(v);
            });
        };

        const stop = onLoaderReady(() => {
            const videos = Array.from(root.querySelectorAll<HTMLVideoElement>("video"));

            const margin = mobile ? 0 : 200;
            // Next reuses the home DOM. An observer entry queued at scrollY=0 can arrive
            // after the cards are back in view. Both observers must use the same live bounds.
            const syncVideo = (v: HTMLVideoElement) => {
                const rect = v.getBoundingClientRect();
                if (!rect.height || !rect.width) return;
                if (rect.bottom >= -margin && rect.top <= window.innerHeight + margin) {
                    wanted.add(v);
                    ensureSrc(v);
                    tryPlay(v);
                    return;
                }

                wanted.delete(v);
                v.pause();
                const far = rect.bottom <= -window.innerHeight * 1.2 || rect.top >= window.innerHeight * 2.2;
                // Keep the decoded frames through the temporary jump to the top of the page.
                if (far && hasSrc(v) && !document.querySelector(`[${WORK_OVERLAY_ATTR}]`)) unload(v);
            };
            const onIntersection: IntersectionObserverCallback = (entries) => {
                for (const entry of entries) syncVideo(entry.target as HTMLVideoElement);
            };
            playIO = new IntersectionObserver(onIntersection, { rootMargin: `${margin}px 0px`, threshold: 0 });
            unloadIO = new IntersectionObserver(onIntersection, { rootMargin: "120% 0px", threshold: 0 });

            // A restored card may never cross an observer threshold again until the user scrolls.
            const syncViewport = () => videos.forEach(syncVideo);
            window.addEventListener(WORK_RESTORED_EVENT, syncViewport, { signal: listeners.signal });
            videos.forEach((v) => {
                playIO!.observe(v);
                unloadIO!.observe(v);
            });

            // recovery: a play() that got rejected, a tab that was backgrounded, a route transition,
            // back/forward cache... none of those fire an intersection event, so poll the wanted set
            timer = window.setInterval(() => {
                wanted.forEach((v) => {
                    if (v.paused && !v.ended) {
                        ensureSrc(v);
                        tryPlay(v);
                    }
                });
            }, RETRY_MS);
            document.addEventListener("visibilitychange", resume);
            window.addEventListener("pageshow", resume);
        });

        return () => {
            stop();
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", resume);
            window.removeEventListener("pageshow", resume);
            playIO?.disconnect();
            unloadIO?.disconnect();
            listeners.abort();
            wanted.forEach((v) => v.pause());
            wanted.clear();
        };
    }, [rootRef, key]); // key: re-scan the <video>s when the works list changes
}
