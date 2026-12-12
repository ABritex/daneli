import { siteConfig } from "@/lib/site";

export type WorkOwnership = "personal" | "client";

export function isWorkOwnership(value: unknown): value is WorkOwnership {
    return value === "personal" || value === "client";
}

/**
 * copyright / ownership wording for portfolio work.
 * keep the holder here so the page copy and JSON-LD stay in sync.
 */
export const workRights = {
    holder: siteConfig.creator,

    /** visible + structured notice. a license note overrides the default line. */
    notice(year?: string | null, ownership: WorkOwnership = "personal", licenseNote?: string | null) {
        const custom = licenseNote?.trim();
        if (custom) return custom;

        const period = year?.trim() || String(new Date().getFullYear());

        if (ownership === "client") {
            return `© ${period} ${siteConfig.creator}. Client work; shown with permission. All rights reserved by the client.`;
        }

        return `© ${period} ${siteConfig.creator}. Original work, owned by the artist. Licensed for viewing only. All rights reserved.`;
    },

    /** gallery items don't carry per-item ownership yet, so keep the collection wording neutral */
    collectionNotice(year?: string | null) {
        const period = year?.trim() || String(new Date().getFullYear());
        return `© ${period} ${siteConfig.creator}. Portfolio work shown for viewing only. Rights remain with the respective owners.`;
    },
};
