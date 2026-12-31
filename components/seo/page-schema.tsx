import { absoluteUrl, siteConfig } from "@/lib/site";
import { JsonLd } from "./json-ld";

type Props = {
    path: string;
    name: string;
    type?: "CollectionPage" | "ContactPage" | "WebPage";
    mainEntity?: Record<string, unknown>;
};

export function PageSchema({ path, name, type = "WebPage", mainEntity }: Props) {
    const url = absoluteUrl(path);
    return (
        <JsonLd
            data={{
                "@context": "https://schema.org",
                "@type": type,
                "@id": `${url}#page`,
                url,
                name,
                isPartOf: { "@id": absoluteUrl("/#website") },
                about: { "@id": absoluteUrl("/#person"), "@type": "Person", name: siteConfig.creator },
                mainEntity,
                breadcrumb: {
                    "@type": "BreadcrumbList",
                    itemListElement: [
                        { "@type": "ListItem", position: 1, name: siteConfig.name, item: absoluteUrl("/") },
                        { "@type": "ListItem", position: 2, name, item: url },
                    ],
                },
            }}
        />
    );
}
