"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { useLayoutEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { services, useMeasurementChoice } from "@/lib/measurement-consent";
import { allowed, filterView, filterVital, measure } from "@/lib/measurement";

export function Measurement() {
    const path = usePathname();
    const search = useSearchParams();
    const choice = useMeasurementChoice();

    const [ready, setReady] = useState(false);

    // Set the permission boundary before the SDKs' passive navigation effects run.
    useLayoutEffect(() => {
        const sync = () => {
            measure(path);
            setReady(!!allowed());
        };
        sync();
        window.addEventListener("hashchange", sync);
        window.addEventListener("pageshow", sync);
        return () => {
            window.removeEventListener("hashchange", sync);
            window.removeEventListener("pageshow", sync);
        };
    }, [path, search, choice]);

    if (!ready || choice !== "allowed" || search.size) return null;
    return (
        <>
            {services.web && <Analytics beforeSend={filterView} />}
            {services.speed && <SpeedInsights sampleRate={0.1} beforeSend={filterVital} />}
        </>
    );
}
