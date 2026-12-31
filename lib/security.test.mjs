import { expect, mock, test } from "bun:test";
import { createRateLimiter, crossSite } from "./rate-limit";
import { readLimited } from "./read-limited";
import { fetchImageAsDataUrl } from "./safe-image-fetch";

test("browser origin follows the incoming host even behind a reverse proxy", () => {
    const request = (origin, host = "example.test") => new Request("https://internal.test/api", {
        headers: { host, origin },
    });
    expect(crossSite(request("https://example.test"))).toBe(false);
    expect(crossSite(request("https://other.test"))).toBe(true);
    expect(crossSite(request("https://example.test:4433"))).toBe(true);
    expect(crossSite(request("null"))).toBe(true);
});

const mail = [];
mock.module("nodemailer", () => ({
    default: {
        createTransport: () => ({
            async sendMail(data) {
                if (data.text.includes("simulate failure")) throw new Error(data.text);
                mail.push(data);
            },
        }),
    },
}));
mock.module("@/lib/db-content", () => ({ getResumeData: async () => ({ profile: { name: "Published", photoUrl: "" } }) }));
mock.module("@/features/resume-page/lib/resume-pdf", () => ({ createResumeElement: async (data) => data.profile.name }));
mock.module("@react-pdf/renderer", () => ({ pdf: (text) => ({ toBlob: async () => new Blob([text]) }) }));
const contact = await import("../app/api/contact/route");
const pdf = await import("../app/api/resume/pdf/route");

const send = (fields = {}, headers = {}) =>
    contact.POST(
        new Request("https://example.test/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...headers },
            body: JSON.stringify({ name: "Test", email: "test@example.invalid", message: "<test>", ...fields }),
        }),
    );

test("contact rejects cross-origin, bot and multi-recipient mail, redacts failures and limits attempts", async () => {
    process.env.GMAIL_USER = "operator@example.invalid";
    process.env.GMAIL_APP_PASSWORD = "test";
    process.env.CONTACT_TO_EMAIL = "fixed@example.invalid";
    process.env.DISABLE_CONTACT = "1";
    expect((await send()).status).toBe(503);
    delete process.env.DISABLE_CONTACT;
    expect((await send({}, { origin: "https://other.test" })).status).toBe(403);
    expect((await send({ website: "bot" })).status).toBe(200);
    expect((await send({ email: "a@example.invalid,b@example.invalid" })).status).toBe(400);
    expect((await send({}, { "content-type": "text/plain" })).status).toBe(415);
    expect(mail.length).toBe(0);
    expect((await send()).status).toBe(200);
    expect(mail[0].to).toBe("fixed@example.invalid");
    expect(mail[0].html).toContain("&lt;test&gt;");
    const previous = console.error;
    const logs = [];
    try {
        console.error = (...args) => logs.push(args.map(String).join(" "));
        expect((await send({ message: "simulate failure" })).status).toBe(500);
    } finally {
        console.error = previous;
    }
    expect(logs).toEqual(["[contact] delivery failed"]);
    const res = await send();
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
});

test("local caps apply across concurrent identities and to a single client", async () => {
    const limiter = createRateLimiter({ max: 1, total: 2, windowMs: 60_000 });
    const checks = await Promise.all(["a", "a", "b", "c"].map(async (id) => limiter.check(id).ok));
    expect(checks).toEqual([true, false, true, false]);
});

test("body reader enforces actual bytes even without declared length", async () => {
    expect(await readLimited(new Response("€€"), 5)).toBeNull();
    expect(await readLimited(new Response("ok", { headers: { "Content-Length": "10" } }), 5)).toBeNull();
});

test("PDF uses the published profile and ignores supplied photos", async () => {
    const result = await pdf.POST(
        new Request("https://example.test/api/resume/pdf", {
            method: "POST",
            body: JSON.stringify({ resume: { profile: { name: "Other", photoUrl: "https://other.test/" } } }),
        }),
    );
    expect(await result.text()).toBe("Published");
});

test("photo fetch rejects arbitrary hosts, credentials, alternate ports and redirects", async () => {
    const original = globalThis.fetch;
    let count = 0;
    process.env.RESUME_PHOTO_HOSTS = "cdn.example.test";
    try {
        globalThis.fetch = async (_, options) => {
            count++;
            if (options.redirect !== "error") throw new Error("expected redirect protection");
            return new Response(null, { status: 302, headers: { Location: "https://other.test" } });
        };
        for (const url of ["http://cdn.example.test", "https://other.test", "https://a@cdn.example.test", "https://cdn.example.test:444", "https://cdn.example.test"]) {
            expect(await fetchImageAsDataUrl(url)).toBeNull();
        }
        expect(count).toBe(1);
    } finally {
        globalThis.fetch = original;
    }
});
