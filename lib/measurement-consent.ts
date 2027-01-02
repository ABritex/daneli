import { useSyncExternalStore } from "react";
import { portfolioOrigin } from "./site";

export const services = {
    google: process.env.NEXT_PUBLIC_DANELI_GA4 === "1",
    web: process.env.NEXT_PUBLIC_DANELI_WEB === "1",
    speed: process.env.NEXT_PUBLIC_DANELI_SPEED === "1",
};

// A grant can never silently expand to additional recipients or purposes.
const enabled = Object.keys(services).filter((key) => services[key as keyof typeof services]);
const grant = "allow:" + enabled.join(",");
const key = "daneli:measurement:v1";
const changed = "daneli:measurement-change";
let blocked = false;

export function consent() {
    if (location.origin !== portfolioOrigin) return "unavailable";
    try {
        if (blocked) return "blocked";
        const value = localStorage.getItem(key);
        if (!enabled.length) return value?.startsWith("allow:") ? "inactive" : "unavailable";
        if (value === grant) return "allowed";
        return value === "deny" ? "denied" : "unset";
    } catch {
        return "blocked";
    }
}

export function chooseMeasurement(allow: boolean) {
    try {
        localStorage.setItem(key, allow ? grant : "deny");
        blocked = false;
    } catch {
        blocked = true;
        try {
            localStorage.removeItem(key);
        } catch {}
    }
    window.dispatchEvent(new Event(changed));
}

function subscribe(listener: () => void) {
    window.addEventListener(changed, listener);
    window.addEventListener("storage", listener);
    window.addEventListener("pageshow", listener);
    return () => {
        window.removeEventListener(changed, listener);
        window.removeEventListener("storage", listener);
        window.removeEventListener("pageshow", listener);
    };
}

export function useMeasurementChoice() {
    return useSyncExternalStore(subscribe, consent, () => "unavailable" as const);
}
