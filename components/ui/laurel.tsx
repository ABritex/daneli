"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

type LaurelProps = {
    topText?: string; // small line above the title, e.g. "Winner"
    label?: string; // bold title, e.g. "Best 3D Animated Film" (always uppercase)
    sublabel?: string; // line under the title, e.g. "FEU Alabang"
    year?: string; // sits in the opening at the bottom of the wreath, e.g. "2026"
    size?: number | string; // max width of the badge: 320, "12rem", "min(60%, 240px)"... the text scales with it
    src?: string; // the wreath svg
    className?: string;
    children?: ReactNode; // replaces the text block entirely
};

/* where the drawn wreath actually is inside the svg, as fractions of the svg box.
   svgs usually carry empty margins (yours has a lot above the leaves), which pushes any text laid out
   against the svg box away from the wreath. we measure the visible pixels once per src and crop to them,
   so every layout number below is relative to the wreath itself */
type Fit = { x: number; y: number; w: number; h: number; ratio: number };

const fits = new Map<string, Fit | null>();
const jobs = new Map<string, Promise<Fit | null>>();

function measureWreath(src: string): Promise<Fit | null> {
    const cached = jobs.get(src);
    if (cached) return cached;
    const job = new Promise<Fit | null>((resolve) => {
        const img = new Image();
        img.onload = () => {
            try {
                const nw = img.naturalWidth || 512;
                const nh = img.naturalHeight || 512;
                const scale = 512 / Math.max(nw, nh);
                const w = Math.max(1, Math.round(nw * scale));
                const h = Math.max(1, Math.round(nh * scale));
                const canvas = document.createElement("canvas");
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                if (!ctx) return resolve(null);
                ctx.drawImage(img, 0, 0, w, h);
                const { data } = ctx.getImageData(0, 0, w, h);
                let minX = w;
                let minY = h;
                let maxX = -1;
                let maxY = -1;
                for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) {
                        if (data[(y * w + x) * 4 + 3] > 12) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX < 0) return resolve(null);
                const bw = maxX - minX + 1;
                const bh = maxY - minY + 1;
                resolve({ x: minX / w, y: minY / h, w: bw / w, h: bh / h, ratio: bw / bh });
            } catch {
                resolve(null);
            }
        };
        img.onerror = () => resolve(null);
        img.src = src;
    }).then((fit) => {
        fits.set(src, fit);
        return fit;
    });
    jobs.set(src, job);
    return job;
}

const PLACEHOLDER_RATIO = 1.66; // typical wreath, only used for the frame or two before the measurement lands

/* every text size is in `cqw` (1% of the badge width), so the text keeps its proportions to the wreath at any
   size: size={160} and size={440} look identical, just bigger / smaller.
   layout (measured from the reference): topText + title + sublabel are centred between the two arms,
   the year sits in the opening at the bottom */
export function Laurel({ topText, label = "AWARD WINNING", sublabel, year, size = 320, src = "/laurel-wreath-laurel_2.svg", className = "", children }: LaurelProps) {
    const [fit, setFit] = useState<Fit | null | undefined>(() => fits.get(src)); // undefined = not measured yet

    useEffect(() => {
        let alive = true;
        if (fits.has(src)) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setFit(fits.get(src) ?? null);
        } else {
            setFit(undefined);
            measureWreath(src).then((f) => alive && setFit(f ?? null));
        }
        return () => {
            alive = false;
        };
    }, [src]);

    const imgStyle: CSSProperties | undefined = fit
        ? { position: "absolute", maxWidth: "none", left: `${-(fit.x / fit.w) * 100}%`, top: `${-(fit.y / fit.h) * 100}%`, width: `${100 / fit.w}%`, height: `${100 / fit.h}%` }
        : undefined;

    return (
        <div className={`relative select-none text-white ${className}`} style={{ width: "100%", maxWidth: size, containerType: "inline-size", fontFamily: '"Neue Montreal", sans-serif' }}>
            <div
                className="relative w-full overflow-hidden transition-opacity duration-300"
                style={{ aspectRatio: fit ? fit.ratio : fit === undefined ? PLACEHOLDER_RATIO : undefined, opacity: fit === undefined ? 0 : 1 }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element -- decorative svg, cropped by css */}
                <img src={src} alt="" aria-hidden="true" draggable={false} className={fit ? "pointer-events-none block" : "pointer-events-none block h-auto w-full"} style={imgStyle} />

                {children ? (
                    <div className="absolute inset-x-[16%] inset-y-0 flex flex-col items-center justify-center text-center">{children}</div>
                ) : (
                    <>
                        {/* top block: "Winner" → title → sublabel, stacked from the top of the wreath */}
                        <div className="absolute inset-x-[15%] top-0 bottom-[18%] flex flex-col items-center justify-center text-center">
                            {topText ? <span className="text-[6.9cqw] font-normal leading-none text-white/85">{topText}</span> : null}
                            <span className={`text-balance text-[8cqw] font-bold uppercase leading-[1.17] tracking-[-0.025em] text-white/90 ${topText ? "mt-[3.2cqw]" : ""}`}>{label}</span>
                            {sublabel ? <span className="mt-[6.4cqw] text-[6.8cqw] font-normal leading-none tracking-[-0.01em] text-white/85">{sublabel}</span> : null}
                        </div>

                        {/* year sits in the opening at the bottom of the wreath */}
                        {year ? (
                            <span className="absolute left-1/2 top-[94.5%] -translate-x-1/2 -translate-y-1/2 text-[7.2cqw] font-medium leading-none tracking-[-0.01em] text-white/85">{year}</span>
                        ) : null}
                    </>
                )}
            </div>
        </div>
    );
}

export default Laurel;
