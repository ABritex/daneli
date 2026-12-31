import { workRights } from "@/lib/licensing";
import { JsonLd } from "@/components/seo/json-ld";
import { proxyMedia } from "@/features/works/data";
import { LandingPage } from "@/features/landing-page";
import { getContactData, getHeroArt, getReelNotes, getReelVideoUrl, getWorks } from "@/lib/db-content";
import { absoluteUrl, createPageMetadata, siteConfig } from "@/lib/site";

export const instant = false;

export const metadata = {
    ...createPageMetadata({ path: "/", title: siteConfig.title, description: siteConfig.description }),
    title: { absolute: siteConfig.title },
};

export default async function Page() {
    const [works, heroArt, reelVideoUrl, reelNotes, contact] = await Promise.all([getWorks(), getHeroArt(), getReelVideoUrl(), getReelNotes(), getContactData()]);
    const previews = works.map(({ id, name, href, tags, media, video }) => ({
        id,
        name,
        href,
        tags,
        media: proxyMedia(media),
        video: video && proxyMedia(video),
    }));
    const url = absoluteUrl("/");
    const person = { "@id": absoluteUrl("/#person") };
    const website = { "@id": absoluteUrl("/#website") };
    const schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                ...website,
                name: siteConfig.name,
                alternateName: siteConfig.creator,
                url,
                description: siteConfig.description,
                inLanguage: "en",
                publisher: person,
                copyrightNotice: workRights.siteNotice,
                acquireLicensePage: absoluteUrl("/contact"),
            },
            {
                "@type": "Person",
                ...person,
                name: siteConfig.creator,
                alternateName: siteConfig.name,
                url,
                image: absoluteUrl("/daniel.webp"),
                email: contact.email,
                jobTitle: "Creative Generalist",
                knowsAbout: ["3D animation", "Motion graphics", "Visual effects", "Cinematography", "Videography"],
                sameAs: contact.socials.map((social) => social.href),
            },
            {
                "@type": "ProfilePage",
                "@id": absoluteUrl("/#profile"),
                url,
                name: siteConfig.title,
                mainEntity: person,
                isPartOf: website,
            },
        ],
    };

    return (
        <>
            <JsonLd data={schema} />
            <LandingPage works={previews} heroArt={heroArt.desktop} heroArtMobile={heroArt.mobile} reelVideoUrl={reelVideoUrl} reelNotes={reelNotes} />
        </>
    );
}
