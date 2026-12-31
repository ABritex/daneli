import { expect, test } from "bun:test";
import { workRights } from "../lib/licensing";
import { siteConfig } from "../lib/site";

test("personal work credits the creator without inventing a year", () => {
    expect(workRights.holder("personal")).toBe(siteConfig.creator);
    expect(workRights.notice("2024", "personal")).toContain("© 2024 " + siteConfig.creator);
    expect(workRights.notice("", "personal")).toContain("© " + siteConfig.creator);
});

test("custom credit overrides default notice and holder", () => {
    expect(workRights.notice("2024", "personal", "  Shared credit  ")).toBe("Shared credit");
    expect(workRights.holder("personal", "Shared credit")).toBeUndefined();
});

test("client and unknown rights never imply a transfer or an exclusive licence", () => {
    for (const ownership of ["client", undefined]) {
        expect(workRights.holder(ownership)).toBeUndefined();
        expect(workRights.notice("2024", ownership)).toContain("respective owners");
    }
});
