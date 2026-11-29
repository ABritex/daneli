type HasPeriod = { period?: string | null };

// "2022-2025", "2022 – 2025" and "2022 — 2025" all land in the same group
export const normPeriod = (p?: string | null) => (p ?? "").replace(/\s*[-–—]\s*/g, " — ").trim();

// same period = one group, groups keep the order the items came in (admin order)
export function groupByPeriod<T extends HasPeriod>(items: T[]) {
    const map = new Map<string, T[]>();
    for (const it of items) {
        const key = normPeriod(it.period);
        const list = map.get(key);
        if (list) list.push(it);
        else map.set(key, [it]);
    }
    return [...map].map(([period, items]) => ({ period, items }));
}

// used by the "sort by year" button in admin: Present = newest
export function endYear(period?: string | null) {
    if (!period) return 0;
    if (/present|now|current/i.test(period)) return 9999;
    const years = period.match(/\d{4}/g);
    return years ? Number(years[years.length - 1]) : 0;
}

export const sortNewestFirst = <T extends HasPeriod>(items: T[]) => [...items].sort((a, b) => endYear(b.period) - endYear(a.period));
