"use client";

import Image from "next/image";
import { useState } from "react";

import { MediaSkeleton } from "@/components/ui/skeleton";

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i;

function isVideoSrc(src: string) {
    return VIDEO_EXT.test(src);
}

function Fallback({ label }: { label: string }) {
    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#111] text-foreground/45">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-foreground/15 text-lg">?</div>
            <p className="font-screener text-[10px] uppercase tracking-[0.28em]">{label}</p>
        </div>
    );
}

type Props = {
    src: string;
    alt: string;
    poster?: string;
    className?: string;
    sizes?: string;
    fill?: boolean;
    autoPlay?: boolean;
    controls?: boolean;
    loading?: "eager" | "lazy";
    fetchPriority?: "high" | "low" | "auto";
};

export function GalleryMedia({
    src,
    alt,
    poster,
    className,
    sizes = "(max-width: 768px) 86vw, 62vh",
    fill = true,
    autoPlay = false,
    controls,
    loading = "lazy",
    fetchPriority = "auto",
}: Props) {
    const [failed, setFailed] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const video = isVideoSrc(src);
    const mediaClass = className ?? (video || !fill ? "absolute inset-0 h-full w-full object-cover" : "object-cover");

    if (failed) return <Fallback label={video ? "Video unavailable" : "Image unavailable"} />;

    if (video) {
        return (
            <>
                <video
                    ref={(node) => {
                        // cached video can be ready before react mounts
                        if (node && node.readyState >= 2 && !loaded) setLoaded(true);
                    }}
                    src={src}
                    poster={poster}
                    autoPlay={autoPlay}
                    muted
                    loop
                    playsInline
                    controls={controls}
                    className={`peer ${mediaClass}`}
                    data-loaded={loaded ? "" : undefined}
                    onLoadedData={() => setLoaded(true)}
                    onError={() => setFailed(true)}
                />
                <MediaSkeleton />
            </>
        );
    }

    if (fill) {
        return (
            <>
                <Image
                    ref={(node) => {
                        // cached images can finish before react attaches onload
                        if (node?.complete && node.naturalWidth && !loaded) setLoaded(true);
                    }}
                    src={src}
                    alt={alt}
                    fill
                    sizes={sizes}
                    loading={loading}
                    fetchPriority={fetchPriority}
                    className={`peer ${mediaClass}`}
                    data-loaded={loaded ? "" : undefined}
                    onLoad={() => setLoaded(true)}
                    onError={() => setFailed(true)}
                />
                <MediaSkeleton />
            </>
        );
    }

    return (
        <>
            {/* eslint-disable-next-line @next/next/no-img-element -- intentional fallback for unknown dimensions */}
            <img
                ref={(node) => {
                    if (node?.complete && node.naturalWidth && !loaded) setLoaded(true);
                }}
                src={src}
                alt={alt}
                loading={loading}
                fetchPriority={fetchPriority}
                decoding="async"
                className={`peer ${mediaClass}`}
                data-loaded={loaded ? "" : undefined}
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
            />
            <MediaSkeleton />
        </>
    );
}
