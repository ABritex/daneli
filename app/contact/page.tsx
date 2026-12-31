import { PageSchema } from "@/components/seo/page-schema";
import type { Metadata } from "next";
import { ContactPage } from "@/features/contact-page";
import { getContactData } from "@/lib/db-content";
import { createPageMetadata } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
    title: "Contact Elijah Daniel Reyes for Film, 3D & VFX",
    description: "Contact Elijah Daniel V. Reyes in Parañaque, Philippines for videography, 3D animation, motion graphics and visual effects projects.",
    path: "/contact",
});

export const instant = false;

export default async function Page() {
    const contact = await getContactData();
    return (
        <>
            <PageSchema path="/contact" name="Contact" type="ContactPage" />
            <ContactPage contact={contact} />
        </>
    );
}
