"use client";

import { useEffect, useState } from "react";
import { TIMEZONE } from "../config";

// just keeps a ticking local time string so the footer feels alive
export function useLocalTime(enabled: boolean) {
    const [time, setTime] = useState("");

    useEffect(() => {
        if (!enabled) return;
        const fmt = new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: TIMEZONE,
        });

        const tick = () => setTime(fmt.format(new Date()));
        tick();

        const id = window.setInterval(tick, 15000);
        return () => window.clearInterval(id);
    }, [enabled]);

    return { time };
}
