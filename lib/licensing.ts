import { siteConfig } from "@/lib/site";

export type WorkOwnership = "personal" | "client";

export function isWorkOwnership(value: unknown): value is WorkOwnership {
    return value === "personal" || value === "client";
}

const artist = siteConfig.creator;

export const workRights = {
    siteNotice: `Original artwork and portfolio design © ${artist} (DanEli). All rights reserved.`,

    // A client relationship or a custom credit does not establish who owns the copyright.
    holder(ownership?: WorkOwnership, licenseNote?: string | null) {
        return ownership === "personal" && !licenseNote?.trim() ? artist : undefined;
    },

    notice(year?: string | null, ownership?: WorkOwnership, licenseNote?: string | null) {
        const custom = licenseNote?.trim();
        if (custom) return custom;
        if (ownership !== "personal") {
            return `Portfolio work by ${artist} (DanEli). Rights remain with the respective owners. Contact the rights holder before reuse.`;
        }
        const date = year?.trim();
        return `© ${date ? date + " " : ""}${artist} (DanEli). All rights reserved. Please request permission before reproducing or adapting this work.`;
    },

    collectionNotice() {
        return `Original artwork © ${artist} (DanEli). All rights reserved. Client and third-party material belongs to its respective owners.`;
    },
};
