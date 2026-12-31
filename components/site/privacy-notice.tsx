"use client";

import { useRef } from "react";
import { siteConfig } from "@/lib/site";

export function PrivacyNotice({ email = siteConfig.email }: { email?: string }) {
    const dialog = useRef<HTMLDialogElement>(null);
    return (
        <>
            <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => dialog.current?.showModal()}
                className="inline-block min-h-6 cursor-pointer font-mono text-xs normal-case tracking-normal text-foreground underline underline-offset-4"
            >
                Privacy
            </button>
            <dialog
                ref={dialog}
                aria-label="Privacy notice"
                data-lenis-prevent=""
                className="fixed inset-0 m-auto max-h-[85dvh] w-[min(90vw,32rem)] overflow-y-auto border border-foreground/30 bg-background p-6 text-left font-sans text-sm leading-relaxed font-normal normal-case tracking-normal text-foreground backdrop:bg-black/70"
            >
                <span className="flex items-center justify-between gap-4">
                    <strong className="text-lg">Privacy</strong>
                    <button type="button" className="min-h-8 cursor-pointer underline underline-offset-4" onClick={() => dialog.current?.close()}>
                        Close
                    </button>
                </span>
                <span className="mt-4 block">
                    {siteConfig.creator} (DanEli) receives your name, email and message through Gmail to respond to your enquiry. Please leave out sensitive details. The portfolio does not save a copy
                    in its database or add you to a mailing list.
                </span>
                <span className="mt-4 block">
                    Messages stay in the mailbox until manually deleted. To ask for access, correction or deletion, or to object to how your information is used, email{" "}
                    <a className="break-all underline underline-offset-4" href={`mailto:${email}`}>
                        {email}
                    </a>
                    . You can also contact the Philippine National Privacy Commission.
                </span>
                <span className="mt-4 block">
                    Vercel and media hosts process connection details such as your IP address to deliver and protect this site. Short-lived counters help prevent spam. Hosting logs and backups follow
                    provider retention settings. Playing a YouTube video connects your browser to Google, which receives your IP address and playback activity.
                </span>
            </dialog>
        </>
    );
}
