"use client";

import { useEffect, useRef } from "react";
import { onLoaderReady } from "../lib/on-loader-ready";
import { useLazyVideos } from "./use-lazy-videos";
import { MQ_DESKTOP_768, mediaMatches } from "@/lib/media";
import { initWorkScrollAnimations } from "./use-work-scroll-animations";

// drives the featured works webgl scene
// `key` changes whenever the list of works changes (they come from the database, so the cards can
// appear after mount). the scene is built from the cards that exist in the DOM, so it has to be rebuilt.
export function useWorkScene(key: string) {
    const rootRef = useRef<HTMLElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useLazyVideos(rootRef, key);

    useEffect(() => {
        const root = rootRef.current;
        const canvas = canvasRef.current;
        if (!root || !canvas) return;

        let teardown: (() => void) | undefined;

        let cancelled = false;
        const stop = onLoaderReady(() => {
            if (!mediaMatches(MQ_DESKTOP_768)) {
                teardown = initWorkScrollAnimations(root, [], root.querySelector<HTMLElement>("[data-section-body]"));
                return;
            }
            void import("./use-work-canvas").then(({ initWorkCanvas }) => {
                if (cancelled) return;
                const canvasState = initWorkCanvas(root, canvas);
                const cleanupScroll = initWorkScrollAnimations(root, canvasState.planes, canvasState.sectionBody);
                teardown = () => {
                    cleanupScroll();
                    canvasState.cleanup();
                };
            });
        });

        return () => {
            cancelled = true;
            stop();
            teardown?.();
        };
    }, [key]);

    return { rootRef, canvasRef };
}
