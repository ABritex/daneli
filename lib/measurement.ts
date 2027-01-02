import type { BeforeSend } from "@vercel/analytics/next";
import type { BeforeSendMiddleware } from "@vercel/speed-insights";
import { consent, services } from "./measurement-consent";
import { portfolioOrigin } from "./site";

const id = "G-L5T1LRXNHK";
const disabled = `ga-disable-${id}` as const;
const adConsent = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
const titles = new Map([
    ["/", "Home"],
    ["/contact", "Contact"],
    ["/resume", "Resume"],
    ["/gallery", "Gallery"],
]);

declare global {
    interface Window {
        dataLayer?: unknown[];
        [disabled]?: boolean;
    }
}

export function publicPage(path: string, url: string, referrer: string, published: boolean) {
    // The SDKs may read document.referrer independently of beforeSend.
    if (url !== portfolioOrigin + path) return null;
    if (referrer && !/^https?:\/\/[a-z0-9.-]+(?::\d+)?\/$/i.test(referrer)) return null;
    const work = published && /^\/work\/[a-zA-Z0-9_-]+$/.test(path);
    const title = work ? "Project" : titles.get(path);
    return title ? { path, url, title, route: work ? "/work/[slug]" : path } : null;
}

type Page = NonNullable<ReturnType<typeof publicPage>>;
let current: Page | null = null;
let lastView: Page | null = null;
let googleScript: HTMLScriptElement | undefined;
let configured = false;
let pending: Page[] = [];

export function allowed() {
    return current && current.url === location.href && consent() === "allowed" ? current : null;
}

// gtag.js reads Arguments objects from the data layer.
function gtag(...args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params -- Google distinguishes Arguments from array commands.
    if (args.length) (window.dataLayer ??= []).push(arguments);
}

function sendViews() {
    if (!allowed()) return;
    if (!configured) {
        gtag("consent", "default", { ...adConsent, analytics_storage: "denied" });
        gtag("consent", "update", { ...adConsent, analytics_storage: "granted" });
        gtag("js", new Date());
        gtag("config", id, {
            send_page_view: false,
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
            page_referrer: "",
            cookie_domain: "none",
            cookie_expires: 60 * 60 * 24 * 90,
        });
        configured = true;
    }
    for (const page of pending.splice(0)) {
        gtag("event", "page_view", {
            send_to: id,
            page_location: page.url,
            page_title: page.title,
            page_referrer: "",
        });
    }
}

function googleView(page: Page) {
    const resume = configured && window[disabled];
    window[disabled] = false;
    if (resume) gtag("consent", "update", { ...adConsent, analytics_storage: "granted" });
    pending.push(page);
    if (configured || googleScript?.dataset.loaded) return sendViews();
    if (googleScript) return;
    const script = document.createElement("script");
    googleScript = script;
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    script.onload = () => {
        script.dataset.loaded = "1";
        sendViews();
    };
    script.onerror = () => {
        pending = [];
        googleScript = undefined;
        script.remove();
    };
    document.head.appendChild(script);
}

function stopMeasurement(withdraw: boolean, samePage: boolean) {
    if (!samePage) {
        current = null;
        pending = [];
        if (window.vaq) window.vaq = window.vaq.filter(([type]) => type !== "pageview");
    }
    if (googleScript && !window[disabled]) {
        window[disabled] = true;
        if (configured) gtag("consent", "update", { ...adConsent, analytics_storage: "denied" });
    }
    if (!withdraw || location.origin !== portfolioOrigin) return;
    try {
        clearGoogleCookies();
    } catch {
        // Some browsers block access to both storage and cookies.
    }
}

function clearGoogleCookies() {
    for (const name of document.cookie.split(";").map((cookie) => cookie.split("=")[0].trim())) {
        if (/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) {
            document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
            document.cookie = name + "=; Max-Age=0; Path=/; Domain=" + location.hostname + "; Secure; SameSite=Lax";
        }
    }
}

export function measure(path: string) {
    const published = path.startsWith("/work/") && !!document.querySelector('[data-public-work="' + CSS.escape(path.slice(6)) + '"]');
    const page = publicPage(path, location.href, document.referrer, published);
    const choice = consent();
    if (!page || choice !== "allowed") {
        return stopMeasurement(choice === "denied" || choice === "blocked", choice === "allowed" && current?.path === path);
    }
    if (current?.url === page.url) {
        // Removing a fragment or query resumes the same page without counting a navigation.
        if (googleScript && window[disabled]) {
            window[disabled] = false;
            if (configured) gtag("consent", "update", { ...adConsent, analytics_storage: "granted" });
            if (googleScript.dataset.loaded) sendViews();
        }
        return;
    }
    current = page;
    if (services.google) googleView(page);
}

// The Next wrappers own their route observers. Recheck live permission even for buffered sends.
export const filterView: BeforeSend = (event) => {
    const active = allowed();
    if (!services.web || !active || event.type !== "pageview" || event.url !== active.url || lastView === active) return null;
    lastView = active;
    return { type: "pageview", url: active.url };
};

export const filterVital: BeforeSendMiddleware = (event) => {
    const active = allowed();
    return services.speed && active && event.type === "vital" && event.url === active.url
        ? { type: "vital", url: active.url, route: active.route } : null;
};
