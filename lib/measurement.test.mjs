import { expect, test } from "bun:test";
import { getWorkSlug } from "../features/works/data";
import { portfolioOrigin as origin } from "./site";

process.env.NEXT_PUBLIC_DANELI_GA4 = "1";
process.env.NEXT_PUBLIC_DANELI_WEB = "1";
process.env.NEXT_PUBLIC_DANELI_SPEED = "1";
const { measure, publicPage, filterView: web, filterVital: speed } = await import("./measurement");
const { chooseMeasurement, consent } = await import("./measurement-consent");

test("work links and public event paths exclude arbitrary URLs and unpublished projects", () => {
    const path = "/work/snickers-commercial";
    expect(getWorkSlug({ href: path + "/?x=1" })).toBe("snickers-commercial");
    for (const href of ["/work/..", "/work/%2F", "/work/placeholder", "/work/one/two", "https://example.invalid/work/x"]) {
        expect(getWorkSlug({ href })).toBe("");
    }
    expect(publicPage(path, origin + path, "", true)?.route).toBe("/work/[slug]");
    expect(publicPage(path, origin + path, "", false)).toBeNull();
    for (const url of ["http://localhost:3000/", "https://preview.vercel.app/", origin + ":8443/", origin + "/?email=private", origin + "/#message"]) {
        expect(publicPage("/", url, "", true)).toBeNull();
    }
    for (const route of ["/api/contact", "/admin", "/draft", "/work/missing", "/work/a@b.co"]) {
        expect(publicPage(route, origin + route, "", false)).toBeNull();
    }
    expect(publicPage("/", origin + "/", "https://example.invalid/private?data=test", true)).toBeNull();
});

test("no script before consent, late loading, withdrawal, one page view per committed public path", () => {
    const scripts = [];
    const storage = new Map();
    const browser = new EventTarget();
    const dom = {
        referrer: "", cookie: "", querySelector: () => null,
        head: { querySelector: () => null, appendChild: script => scripts.push(script) },
        createElement: () => ({ dataset: {} }),
    };
    const globals = {
        window: browser, document: dom, location: new URL(origin),
        localStorage: {
            getItem: key => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, value),
            removeItem: key => storage.delete(key),
        },
    };
    const original = Object.getOwnPropertyDescriptors(globalThis);
    for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true });
    try {
        const sync = () => measure(location.pathname);
        sync();
        chooseMeasurement(false);
        sync();
        expect(scripts).toHaveLength(0);
        expect(browser.dataLayer).toBeUndefined();
        chooseMeasurement(true);
        sync();
        expect(scripts).toHaveLength(1);
        const google = scripts.find(script => script.src.endsWith("id=G-L5T1LRXNHK"));
        chooseMeasurement(false);
        sync();
        google.onload();
        expect(browser.dataLayer).toBeUndefined();
        expect(web({ type: "pageview", url: location.href })).toBeNull();
        expect(speed({ type: "vital", url: location.href })).toBeNull();
        chooseMeasurement(true);
        sync();
        sync();
        expect(web({ type: "event", url: location.href })).toBeNull();
        expect(speed({ type: "vital", url: location.href + "?secret" })).toBeNull();
        expect(speed({ type: "vital", url: location.href })?.route).toBe("/");
        const views = [];
        for (const url of ["/", "/#fragment", "/", "/gallery", "/gallery", "/contact", "/"]) {
            location.href = origin + url;
            sync();
            if (web({ type: "pageview", url: location.href })) views.push(location.pathname);
        }
        const calls = browser.dataLayer.map(command => Array.from(command));
        const expected = ["/", "/gallery", "/contact", "/"];
        expect(calls.filter(([name]) => name === "config")).toHaveLength(1);
        expect(calls.find(([name]) => name === "config")[2].send_page_view).toBe(false);
        expect(calls.filter(([name]) => name === "event").map(([, , params]) => params.page_location)).toEqual(expected.map(path => origin + path));
        expect(views).toEqual(expected);
        expect(scripts).toHaveLength(1);
        storage.clear();
        expect(web({ type: "pageview", url: location.href })).toBeNull();
        sync();
        expect(browser["ga-disable-G-L5T1LRXNHK"]).toBe(true);
        globals.localStorage.setItem = () => { throw new Error("blocked"); };
        chooseMeasurement(true);
        expect(consent()).toBe("blocked");
    } finally {
        for (const key of Object.keys(globals)) {
            if (original[key]) Object.defineProperty(globalThis, key, original[key]);
            else delete globalThis[key];
        }
    }
});
