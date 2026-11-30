import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WorkTransitionProvider } from "@/features/works";
import { ConsoleEasterEgg, GrainOverlay, IntroSequence, Loader, SiteHeader, SmoothScroll, SpaceBackground } from "@/components/site";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl, siteConfig } from "@/lib/site";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL(siteConfig.url),
    title: {
        default: siteConfig.title,
        template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
    applicationName: siteConfig.name,
    creator: siteConfig.creator,
    publisher: siteConfig.creator,
    alternates: {
        canonical: "/",
    },
    openGraph: {
        type: "website",
        locale: "en_US",
        url: siteConfig.url,
        siteName: siteConfig.name,
        title: siteConfig.title,
        description: siteConfig.description,
        images: [
            {
                url: siteConfig.ogImage,
                width: 1200,
                height: 630,
                alt: `${siteConfig.name} portfolio`,
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: siteConfig.title,
        description: siteConfig.description,
        images: [siteConfig.ogImage],
    },
    verification: {
        google: "REIukAXfWn85SoUYMec7tx3a-xWFqhA4naFKep6eaWY",
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
        },
    },
};

const BOOT = `(function(){
  try {
    var d = document.documentElement;
    var isHome = location.pathname === "/";
    d.dataset.loader = isHome ? "playing" : "skip";
    if (!isHome) {
      d.dataset.intro = "color";
      d.style.setProperty("--intro-hold", "0ms");
      d.style.setProperty("--intro-shift", "0ms");
    }
    try { history.scrollRestoration = "manual"; } catch(e) {}
    try { if (location.hash) { history.replaceState(null, "", location.pathname + location.search); } } catch(e) {}
    try { window.scrollTo(0, 0); } catch(e) {}
    window.addEventListener("beforeunload", function(){ try { window.scrollTo(0, 0); } catch(e) {} });
    window.addEventListener("pageshow", function(e){
      if (e.persisted && d.dataset.loader === "playing") {
        d.dataset.loader = "done";
      }
    });
    setTimeout(function () {
      if (d.dataset.loader !== "playing") return;
      d.dataset.loader = "done";
      d.dataset.intro = "color";
      if (document.body) document.body.style.overflow = "";
      var l = document.getElementById("daneli-loader");
      if (l) l.style.display = "none";
    }, 15000);
  } catch(e) {
    try { document.documentElement.dataset.loader = "skip"; } catch(_){}
  }
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const personId = `${siteConfig.url}/#person`;
    const websiteId = `${siteConfig.url}/#website`;

    const websiteJsonLd = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": websiteId,
        name: siteConfig.name,
        alternateName: "DanEli",
        url: siteConfig.url,
        description: siteConfig.description,
        inLanguage: "en",
        publisher: { "@id": personId },
    };

    const personJsonLd = {
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": personId,
        name: siteConfig.creator,
        alternateName: ["Elijah Reyes", "Elijah Daniel", "Daniel Reyes", "Daniel Eli Reyes", "DanEli"],
        url: siteConfig.url,
        image: absoluteUrl(siteConfig.ogImage),
        email: siteConfig.email,
        jobTitle: "Creative Director & Visual Designer",
        description: "Creative generalist working across cinematography, 3D motion, VFX, and visual storytelling.",
        knowsAbout: ["Cinematography", "3D motion", "VFX", "Visual design", "Creative direction"],
    };

    const profileJsonLd = {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        "@id": `${siteConfig.url}/#profile`,
        url: siteConfig.url,
        name: `${siteConfig.creator} — Portfolio`,
        mainEntity: { "@id": personId },
        isPartOf: { "@id": websiteId },
    };

    return (
        <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <head>
                <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PL7HWSM9"></script>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
                    }}
                />
                <script dangerouslySetInnerHTML={{ __html: BOOT }} />
            </head>
            <body className="min-h-full flex flex-col">
                <noscript>
                    <iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PL7HWSM9" height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
                </noscript>
                <JsonLd data={[websiteJsonLd, personJsonLd, profileJsonLd]} />
                <ConsoleEasterEgg />
                <SmoothScroll>
                    <WorkTransitionProvider>
                        <SpaceBackground />
                        <Loader />
                        <GrainOverlay />
                        <IntroSequence />
                        <SiteHeader />
                        <div className="relative z-[1]">{children}</div>
                    </WorkTransitionProvider>
                </SmoothScroll>
            </body>
        </html>
    );
}
