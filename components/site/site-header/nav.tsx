"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
    { label: "Home", href: "/" },
    { label: "Work", href: "/#work" },
    { label: "Gallery", href: "/gallery" },
    { label: "About", href: "/#about" },
];

const SECONDARY = { label: "Resume", href: "/resume" };
const PRIMARY = { label: "Contact", href: "/contact" };

const idx = (i: number) => ({ "--i": i }) as React.CSSProperties;

const buttonBase = "inline-flex min-h-11 items-center justify-center rounded-[16px] px-5 py-2.5 text-sm font-medium leading-none transition-colors duration-200";

/**
 * Text roll: on hover the label slides up and out, and a copy slides in from below.
 * The parent link must carry the `group/roll` class.
 * `hoverClass` is the colour of the incoming copy (links go from dim to full white).
 */
function Roll({ children, hoverClass = "" }: { children: string; hoverClass?: string }) {
    const move = "transition-transform duration-[450ms] ease-[cubic-bezier(.22,1,.36,1)]";
    return (
        <span className="relative inline-flex overflow-hidden">
            <span className={`block py-[3px] ${move} group-hover/roll:-translate-y-full group-focus-visible/roll:-translate-y-full`}>{children}</span>
            <span aria-hidden="true" className={`absolute inset-0 block translate-y-full py-[3px] ${move} ${hoverClass} group-hover/roll:translate-y-0 group-focus-visible/roll:translate-y-0`}>
                {children}
            </span>
        </span>
    );
}

export function Nav() {
    const pathname = usePathname();
    const isActive = (href: string) => {
        if (href.includes("#")) return false;
        return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
    };

    return (
        <nav className="relative flex h-full w-full items-center justify-center py-0" aria-label="Primary">
            <div style={idx(0)} className="nav-item flex items-center gap-1.5 rounded-[22px] border border-foreground/[0.15] bg-background/80 p-2 backdrop-blur-xl md:gap-2">
                <div className="hidden items-center gap-1 pl-3 pr-2 md:flex">
                    {NAV_LINKS.map((item, i) => (
                        <Link key={item.href} href={item.href} style={idx(i + 1)} className="nav-item group/roll px-2.5 py-2 text-sm font-medium leading-none text-foreground/55">
                            <Roll hoverClass="text-foreground">{item.label}</Roll>
                        </Link>
                    ))}
                </div>

                <Link
                    href={SECONDARY.href}
                    style={idx(3)}
                    aria-current={isActive(SECONDARY.href) ? "page" : undefined}
                    className={`nav-item group/roll ${buttonBase} border border-foreground/25 text-foreground hover:bg-foreground/10`}
                >
                    <Roll>{SECONDARY.label}</Roll>
                </Link>

                <span style={idx(4)} className="nav-item inline-flex">
                    <Link
                        href={PRIMARY.href}
                        aria-current={isActive(PRIMARY.href) ? "page" : undefined}
                        className={`group/roll rgb-btn relative ${buttonBase} bg-foreground text-background hover:bg-foreground/85`}
                    >
                        <Roll>{PRIMARY.label}</Roll>
                    </Link>
                </span>
            </div>
        </nav>
    );
}

export default Nav;
