"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";
import { Nav } from "./nav";

const getLenis = () => (window as unknown as { __lenis?: Lenis }).__lenis;

const MENU_LINKS = [
    { label: "Home", href: "/" },
    { label: "Work", href: "/#work" },
    { label: "Gallery", href: "/gallery" },
    { label: "About", href: "/#about" },
    { label: "Resume", href: "/resume" },
    { label: "Contact", href: "/contact" },
];

const SLIDE_MS = 650;
const idx = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function SiteHeader() {
    const pathname = usePathname();
    const menuRef = useRef<HTMLDivElement>(null);
    const openRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const [hidden, setHidden] = useState(false);
    const [open, setOpen] = useState(false);
    const [prevPathname, setPrevPathname] = useState(pathname);
    if (pathname !== prevPathname) {
        setPrevPathname(pathname);
        if (open) setOpen(false);
    }

    // skip intro on inner pages
    useEffect(() => {
        if (pathname === "/") return;
        const root = document.documentElement;
        root.dataset.loader = "skip";
        root.dataset.intro = "color";
        root.style.setProperty("--intro-hold", "0ms");
        root.style.setProperty("--intro-shift", "0ms");

        // nav items can stay hidden after SPA nav, force them visible
        document.querySelectorAll<HTMLElement>(".nav-item").forEach((el) => {
            el.style.opacity = "1";
            el.style.animation = "none";
            el.style.transform = "none";
        });
    }, [pathname]);

    // hide header once the footer scrolls under it
    useEffect(() => {
        let cleanupLenis: (() => void) | undefined;

        const apply = () => {
            // only when the header actually overlaps the footer
            // ignore hidden footers from activity pages
            const footer = Array.from(document.querySelectorAll("footer")).find((f) => f.getClientRects().length > 0);
            if (!footer) {
                setHidden(false);
                return;
            }
            const headerBottom = 100; // header bar bottom, aligned to the 100px grid line
            const { top } = footer.getBoundingClientRect();
            setHidden(top < headerBottom);
        };

        const onScroll = () => apply();
        const attachLenis = () => {
            const lenis = getLenis();
            if (!lenis || cleanupLenis) return;
            const onLenis = () => apply();
            lenis.on("scroll", onLenis);
            cleanupLenis = () => lenis.off("scroll", onLenis);
        };

        attachLenis();
        window.addEventListener("scroll", onScroll, { passive: true });
        // lenis mounts after us, poll until it shows
        const poll = window.setInterval(() => {
            attachLenis();
            if (cleanupLenis) window.clearInterval(poll);
        }, 100);
        const stopPoll = window.setTimeout(() => window.clearInterval(poll), 4000);

        apply();
        // scroll settles late after route changes, recheck a few times
        const settle = [0, 120, 400, 900].map((ms) => window.setTimeout(() => apply(), ms));

        return () => {
            window.removeEventListener("scroll", onScroll);
            window.clearInterval(poll);
            window.clearTimeout(stopPoll);
            settle.forEach((t) => window.clearTimeout(t));
            cleanupLenis?.();
        };
    }, [pathname]);

    // mobile menu
    const closeMenu = useCallback(() => {
        setOpen(false);
        const menu = menuRef.current;
        if (menu) {
            menu.style.transform = "translateY(-100%)";
            menu.style.pointerEvents = "none";
            window.setTimeout(() => {
                if (!menu.style.transform || menu.style.transform === "translateY(-100%)") {
                    menu.style.visibility = "hidden";
                }
            }, SLIDE_MS);
        }
    }, []);

    // open: lock scroll, trap focus, Esc closes
    useEffect(() => {
        if (!open) return;
        getLenis()?.stop();
        const menu = menuRef.current;
        const opener = openRef.current;
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                closeMenu();
                return;
            }
            if (e.key !== "Tab" || !menu) return;
            const items = Array.from(menu.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")).filter((el) => el.tabIndex !== -1);
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", onKey);
            if (document.documentElement.dataset.loader !== "playing") getLenis()?.start();
            opener?.focus();
        };
    }, [open, closeMenu]);

    /** scroll to a home section, plain scroll if lenis is missing */
    const scrollToSection = (hash: string) => {
        const target = document.querySelector<HTMLElement>(hash);
        if (!target) return;
        const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY);
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(y, { duration: 1.6, force: true });
        else window.scrollTo({ top: y, behavior: "smooth" });
    };

    const onMenuLink = (e: React.MouseEvent, href: string) => {
        const onHome = pathname === "/";
        const hash = href.startsWith("/#") ? href.slice(1) : null;

        // close first, hand lenis back now instead of waiting for cleanup
        closeMenu();
        if (document.documentElement.dataset.loader !== "playing") getLenis()?.start();

        // other page: let next navigate, route change closes the menu
        if (!onHome) return;

        // home: Work/About glide to the section, Home goes to top
        if (hash || href === "/") {
            e.preventDefault();
            window.setTimeout(() => {
                if (hash) scrollToSection(hash);
                else {
                    const lenis = getLenis();
                    if (lenis) lenis.scrollTo(0, { duration: 1.6, force: true });
                    else window.scrollTo({ top: 0, behavior: "smooth" });
                }
            }, 350);
        }
    };

    const barBase = "fixed left-0 right-0 top-6 z-40 flex h-[76px] items-center px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] md:px-8";
    const stripBase = "fixed left-0 right-0 top-0 z-40 h-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)]";
    const hiddenClass = "-translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none";

    const circleBtn =
        "inline-flex size-11 items-center justify-center rounded-full border border-foreground/[0.12] bg-foreground/[0.09] text-foreground backdrop-blur-xl transition-colors duration-200 hover:bg-foreground/[0.16]";

    return (
        <>
            <div aria-hidden="true" className={`${stripBase} ${hidden ? hiddenClass : "translate-y-0 opacity-100"}`} />
            <div className={`${barBase} ${hidden ? hiddenClass : "translate-y-0 opacity-100"}`}>
                <div className="relative flex h-full w-full items-center">
                    {/* mobile: hamburger left */}
                    <button
                        ref={openRef}
                        type="button"
                        aria-label="Open menu"
                        aria-expanded={open}
                        aria-controls="mobile-menu"
                        onClick={() => setOpen(true)}
                        style={idx(0)}
                        className={`nav-item absolute left-0 top-1/2 -translate-y-1/2 md:hidden ${circleBtn}`}
                    >
                        <span aria-hidden="true" className="flex flex-col gap-[5px]">
                            <span className="block h-px w-[18px] bg-current" />
                            <span className="block h-px w-[18px] bg-current" />
                        </span>
                    </button>

                    {/* logo: centred on mobile, left on desktop */}
                    <Link
                        href="/"
                        data-intro-logo=""
                        aria-label="DanEli home"
                        className="nav-item absolute left-1/2 z-10 -translate-x-1/2 inline-flex opacity-55 transition-opacity duration-200 hover:opacity-100 md:left-[15px] md:translate-x-0"
                        style={{ "--i": 0 } as React.CSSProperties}
                    >
                        <span
                            aria-hidden="true"
                            className="block h-8 w-8 bg-foreground md:h-10 md:w-10"
                            style={{
                                maskImage: "url(/daneli-word/daneli_logo.svg)",
                                WebkitMaskImage: "url(/daneli-word/daneli_logo.svg)",
                                maskSize: "contain",
                                WebkitMaskSize: "contain",
                                maskRepeat: "no-repeat",
                                WebkitMaskRepeat: "no-repeat",
                                maskPosition: "center",
                                WebkitMaskPosition: "center",
                            }}
                        />
                    </Link>

                    {/* desktop nav pill */}
                    <div className="hidden h-full w-full md:block">
                        <Nav />
                    </div>

                    {/* mobile: contact right */}
                    <span style={idx(1)} className="nav-item absolute right-0 top-1/2 inline-flex -translate-y-1/2 md:hidden">
                        <Link
                            href="/contact"
                            prefetch={false}
                            className="rgb-btn relative inline-flex min-h-11 items-center justify-center rounded-[16px] bg-foreground px-5 py-2.5 text-sm font-medium leading-none text-background transition-colors duration-200 hover:bg-foreground/85"
                        >
                            Contact
                        </Link>
                    </span>
                </div>
            </div>

            {/* mobile menu, slides down */}
            <div
                ref={menuRef}
                id="mobile-menu"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                aria-hidden={!open}
                className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#1b1b1b] text-foreground md:hidden"
                style={{
                    transform: open ? "translateY(0)" : "translateY(-100%)",
                    transition: `transform ${SLIDE_MS}ms cubic-bezier(.7,0,.2,1), visibility 0s linear ${open ? "0ms" : `${SLIDE_MS}ms`}`,
                    visibility: open ? "visible" : "hidden",
                    pointerEvents: open ? "auto" : "none",
                }}
            >
                {/* back button sits where the hamburger was */}
                <button ref={closeRef} type="button" onClick={closeMenu} tabIndex={open ? 0 : -1} className="absolute left-6 top-10 inline-flex min-h-11 items-center gap-3">
                    <span className={circleBtn}>
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]" aria-hidden="true">
                            <path d="M16 10H4M9 5l-5 5 5 5" />
                        </svg>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.32em] text-foreground/55">Back</span>
                </button>

                <div className="flex min-h-full flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-24">
                    <ul className="mt-auto mb-10">
                        {MENU_LINKS.map((l, i) => (
                            <li key={l.href} className="overflow-hidden">
                                <Link
                                    href={l.href}
                                    onClick={(e) => onMenuLink(e, l.href)}
                                    tabIndex={open ? 0 : -1}
                                    className="block py-[0.18em] text-[clamp(1.75rem,min(9.5vw,7vh),3rem)] font-medium leading-[1.1] tracking-[-0.03em] text-foreground"
                                    style={{
                                        transform: open ? "translateY(0)" : "translateY(110%)",
                                        opacity: open ? 1 : 0,
                                        transition: `transform 700ms cubic-bezier(.22,1,.36,1) ${open ? 260 + i * 60 : 0}ms, opacity 500ms ease ${open ? 260 + i * 60 : 0}ms`,
                                    }}
                                >
                                    {l.label}
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <p
                        className="font-mono text-[10px] uppercase leading-[1.8] tracking-[0.28em] text-foreground/40"
                        style={{
                            opacity: open ? 1 : 0,
                            transition: `opacity 600ms ease ${open ? 650 : 0}ms`,
                        }}
                    >
                        © 2026 Elijah Daniel V. Reyes
                    </p>
                </div>
            </div>
        </>
    );
}
