"use client";

import { useEffect, useRef, useState } from "react";
import { SCROLL_TO_EVENT } from "../hooks/use-smooth-horizontal-scroll";

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ACCENT = "#ff5a4a";

/* a glass dock with a draggable handle. one tick per panel (click = glide to that panel), the current
   panel lights up, the counter reads 03 / 07, and the handle stretches with scroll speed.
   it never writes scrollLeft: it sends { left } to the smooth-scroll loop, which glides there.
   everything that changes per scroll frame is written straight to the DOM, so React never re-renders on scroll */
export function ScrollScrubber({ trackRef }: { trackRef: React.RefObject<HTMLDivElement | null> }) {
    const railRef = useRef<HTMLDivElement>(null);
    const fillRef = useRef<HTMLDivElement>(null);
    const thumbRef = useRef<HTMLDivElement>(null);
    const thumbBodyRef = useRef<HTMLSpanElement>(null);
    const countRef = useRef<HTMLSpanElement>(null);

    const [snaps, setSnaps] = useState<number[]>([]); // scrollLeft that centres each panel
    const snapsRef = useRef<number[]>([]);
    const maxRef = useRef(0);
    const [maxVal, setMaxVal] = useState(0);
    const idxRef = useRef(-1);
    const dragRef = useRef(false);
    const stretchRef = useRef(1);
    const lastRef = useRef({ ratio: 0, t: 0 });
    const stretchTimer = useRef(0);

    const go = (left: number) => trackRef.current?.dispatchEvent(new CustomEvent(SCROLL_TO_EVENT, { detail: { left } }));

    const paintThumb = () => {
        const body = thumbBodyRef.current;
        if (body) body.style.transform = `scale(${dragRef.current ? 1.12 : 1}) scaleX(${stretchRef.current})`;
    };

    const sync = () => {
        const el = trackRef.current;
        const fill = fillRef.current;
        const thumb = thumbRef.current;
        if (!el || !fill || !thumb) return;

        const max = maxRef.current;
        const ratio = max > 0 ? clamp(el.scrollLeft / max, 0, 1) : 0;
        thumb.style.left = `${ratio * 100}%`;
        thumb.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
        fill.style.transform = `translateY(-50%) scaleX(${ratio})`;

        // current panel = the snap closest to where we are
        let best = 0;
        let bestD = Infinity;
        snapsRef.current.forEach((s, i) => {
            const d = Math.abs(s - el.scrollLeft);
            if (d < bestD) {
                bestD = d;
                best = i;
            }
        });
        if (best !== idxRef.current) {
            idxRef.current = best;
            if (countRef.current) countRef.current.textContent = pad(best + 1);
            railRef.current?.querySelectorAll<HTMLElement>("[data-tick]").forEach((tick, j) => {
                const line = tick.firstElementChild as HTMLElement | null;
                if (!line) return;
                const on = j === best;
                line.style.height = on ? "18px" : "8px";
                line.style.background = on ? ACCENT : "";
            });
        }

        // stretch the handle with speed, settle back when the scroll stops
        const now = performance.now();
        const { ratio: lr, t: lt } = lastRef.current;
        const dt = (now - lt) / 1000;
        if (lt && dt > 0 && dt < 0.2) {
            stretchRef.current = 1 + Math.min(0.8, (Math.abs(ratio - lr) / dt) * 0.4);
            paintThumb();
            window.clearTimeout(stretchTimer.current);
            stretchTimer.current = window.setTimeout(() => {
                stretchRef.current = 1;
                paintThumb();
            }, 90);
        }
        lastRef.current = { ratio, t: now };
    };

    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;

        const measure = () => {
            const max = Math.max(0, el.scrollWidth - el.clientWidth);
            maxRef.current = max;
            setMaxVal(max);
            const box = el.getBoundingClientRect();
            const raw = Array.from(el.children).map((c) => {
                const r = (c as HTMLElement).getBoundingClientRect();
                const left = r.left - box.left + el.scrollLeft;
                return clamp(left + r.width / 2 - el.clientWidth / 2, 0, max);
            });
            // panels at the very start / end clamp to the same spot: keep one tick for those
            const uniq = raw.filter((v, i) => i === 0 || Math.abs(v - raw[i - 1]) > 4);
            snapsRef.current = uniq;
            idxRef.current = -1;
            setSnaps((prev) => (prev.length === uniq.length && prev.every((v, i) => Math.abs(v - uniq[i]) < 2) ? prev : uniq));
            sync();
        };

        measure();
        el.addEventListener("scroll", sync, { passive: true });
        window.addEventListener("resize", measure);
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        const mo = new MutationObserver(measure);
        mo.observe(el, { childList: true });
        const raf = requestAnimationFrame(measure);
        document.fonts?.ready.then(measure);

        return () => {
            el.removeEventListener("scroll", sync);
            window.removeEventListener("resize", measure);
            ro.disconnect();
            mo.disconnect();
            cancelAnimationFrame(raf);
            window.clearTimeout(stretchTimer.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [trackRef]);

    useEffect(() => {
        idxRef.current = -1;
        sync();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [snaps]);

    if (snaps.length < 2) return null;

    const leftFromX = (clientX: number) => {
        const r = railRef.current?.getBoundingClientRect();
        if (!r) return 0;
        return clamp((clientX - r.left) / r.width, 0, 1) * maxVal;
    };

    const step = (dir: number) => {
        const i = clamp((idxRef.current < 0 ? 0 : idxRef.current) + dir, 0, snaps.length - 1);
        go(snaps[i]);
    };

    return (
        <div className="pointer-events-auto flex select-none items-center gap-3 rounded-full border border-foreground/30 bg-background/80 px-5 py-1.5 backdrop-blur-md">
            <span className="w-5 text-right font-screener text-[10px] tracking-[0.2em] text-foreground">
                <span ref={countRef}>01</span>
            </span>

            <div
                ref={railRef}
                className="relative mx-6 h-10 w-[min(44vw,320px)] cursor-grab touch-none active:cursor-grabbing"
                onPointerDown={(e) => {
                    if ((e.target as HTMLElement).closest("[data-tick]")) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dragRef.current = true;
                    paintThumb();
                    go(leftFromX(e.clientX));
                }}
                onPointerMove={(e) => {
                    if (dragRef.current) go(leftFromX(e.clientX));
                }}
                onPointerUp={() => {
                    dragRef.current = false;
                    paintThumb();
                }}
                onPointerCancel={() => {
                    dragRef.current = false;
                    paintThumb();
                }}
            >
                <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-foreground/25" />
                <div ref={fillRef} className="absolute inset-x-0 top-1/2 h-px origin-left bg-foreground" style={{ transform: "translateY(-50%) scaleX(0)" }} />

                {snaps.map((s, i) => (
                    <button
                        key={i}
                        type="button"
                        data-tick=""
                        aria-label={`Go to panel ${i + 1}`}
                        onClick={() => go(s)}
                        className="absolute top-1/2 flex h-6 w-4 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center"
                        style={{ left: `${maxVal > 0 ? (s / maxVal) * 100 : 0}%` }}
                    >
                        <span className="block w-px bg-foreground/45 transition-all duration-300" style={{ height: 8 }} />
                    </button>
                ))}

                <div
                    ref={thumbRef}
                    role="slider"
                    tabIndex={0}
                    aria-label="Scroll through the project"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={0}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); step(1); }
                        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); step(-1); }
                        else if (e.key === "Home") { e.preventDefault(); go(0); }
                        else if (e.key === "End") { e.preventDefault(); go(maxRef.current); }
                    }}
                    className="absolute top-1/2 z-10 h-8 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff5a4a]"
                    style={{ left: 0 }}
                >
                    <span
                        ref={thumbBodyRef}
                        className="flex h-full w-full items-center justify-center gap-1.5 rounded-full bg-foreground text-background shadow-[0_0_0_4px_rgba(255,90,74,0.0)] transition-transform duration-[350ms] ease-[cubic-bezier(.22,1,.36,1)] hover:shadow-[0_0_0_4px_rgba(255,90,74,0.35)]"
                    >
                        <svg width="7" height="10" viewBox="0 0 7 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5.5 1 1.5 5l4 4" />
                        </svg>
                        <svg width="7" height="10" viewBox="0 0 7 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M1.5 1l4 4-4 4" />
                        </svg>
                    </span>
                </div>
            </div>

            <span className="w-5 font-screener text-[10px] tracking-[0.2em] text-foreground/45">{pad(snaps.length)}</span>
        </div>
    );
}
