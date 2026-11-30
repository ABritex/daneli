"use client";

import { useEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";

/**
 * Skeleton primitives. Place at: components/ui/skeleton.tsx
 * Requires the `--animate-skeleton-sweep` token in globals.css (see docs/skeleton-loading.md).
 *
 * Elements are <span>s on purpose: they are used inside <button>/<a>, where <div> is invalid HTML.
 */

const SHIMMER =
    "overflow-hidden bg-muted after:absolute after:inset-0 after:animate-skeleton-sweep after:bg-[linear-gradient(90deg,transparent,rgb(230_229_224/0.07),transparent)] motion-reduce:after:animate-none";

/** Generic placeholder block. Give it a size (and `relative`/`absolute`) via className. */
export function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
    return <span aria-hidden="true" data-skeleton="" className={["relative block", SHIMMER, className].join(" ")} style={style} />;
}

/**
 * Overlay that fills its positioned parent and fades out once the media before it loads.
 *
 * RULES (the CSS depends on them):
 *  1. The media element (<img>/<video>/<iframe>) must have the `peer` class.
 *  2. The media must set `data-loaded=""` when it has loaded.
 *  3. <MediaSkeleton /> must be a LATER SIBLING of the media, inside the same `relative` parent.
 */
export function MediaSkeleton({ className = "" }: { className?: string }) {
    return (
        <span
            aria-hidden="true"
            data-skeleton=""
            className={[
                "pointer-events-none absolute inset-0 block rounded-[inherit]",
                SHIMMER,
                "transition-opacity duration-500 ease-out peer-data-[loaded]:opacity-0 peer-data-[failed]:after:hidden",
                className,
            ].join(" ")}
        />
    );
}

type LazyImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "width" | "height"> & {
    src: string;
    alt: string;
    /** Intrinsic size. Used only for the reserved aspect ratio, so the skeleton has the exact final shape. */
    width: number;
    height: number;
    /** Classes for the wrapper (size/radius). The wrapper reserves space with aspect-ratio. */
    wrapperClassName?: string;
};

/**
 * Standalone image with a skeleton in the exact same box. Use outside Masonry
 * (hero, cards, avatars). It reserves space, so there is no layout shift.
 */
export function LazyImage({ src, alt, width, height, wrapperClassName = "", className = "", ...rest }: LazyImageProps) {
    const ref = useRef<HTMLImageElement>(null);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        // cached images can finish before React attaches onLoad
        if (ref.current?.complete && ref.current.naturalWidth) setLoaded(true);
    }, [src]);

    return (
        <span className={["relative block overflow-hidden", wrapperClassName].join(" ")} style={{ aspectRatio: `${width} / ${height}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                {...rest}
                ref={ref}
                src={src}
                alt={alt}
                decoding="async"
                data-loaded={loaded ? "" : undefined}
                onLoad={(e) => {
                    setLoaded(true);
                    rest.onLoad?.(e);
                }}
                onError={(e) => {
                    setLoaded(true);
                    rest.onError?.(e);
                }}
                className={["peer block h-full w-full object-cover opacity-0 transition-opacity duration-500 data-[loaded]:opacity-100", className].join(" ")}
            />
            <MediaSkeleton />
        </span>
    );
}
