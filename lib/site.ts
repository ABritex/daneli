import type { Metadata } from "next";

export const siteConfig = {
    name: "DanEli",
    title: "DanEli | Elijah Daniel Reyes – 3D Motion, VFX & Film",
    description: "Elijah Daniel V. Reyes (DanEli) is a creative generalist in Parañaque, Philippines. Explore his 3D animation, motion graphics, VFX and cinematography.",
    url: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://dan-eli.vercel.app").origin,
    locale: "en_PH",
    ogImage: "/opengraph-image",
    creator: "Elijah Daniel V. Reyes",
    email: "danelidevr@gmail.com",
} as const;

export const absoluteUrl = (path: string) => new URL(path, siteConfig.url).toString();

type PageMetadataOptions = {
    title: string;
    description: string;
    path: string;
    image?: string;
    imageAlt?: string;
};

export function createPageMetadata({ title, description, path, image = siteConfig.ogImage, imageAlt = `${siteConfig.name} portfolio` }: PageMetadataOptions): Metadata {
    const socialTitle = path === "/" ? title : `${title} | ${siteConfig.name}`;
    const imageEntry = {
        url: image,
        alt: imageAlt,
        ...(image === siteConfig.ogImage ? { width: 1200, height: 630 } : {}),
    };

    return {
        title,
        description,
        alternates: {
            canonical: path,
        },
        openGraph: {
            type: "website",
            siteName: siteConfig.name,
            locale: siteConfig.locale,
            title: socialTitle,
            description,
            url: absoluteUrl(path),
            images: [imageEntry],
        },
        twitter: {
            card: "summary_large_image",
            title: socialTitle,
            description,
            images: [image],
        },
    };
}
