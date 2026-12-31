import { NextResponse } from "next/server";
import { readLimited } from "@/lib/read-limited";
import nodemailer from "nodemailer";
import { clientIp, createRateLimiter, crossSite } from "@/lib/rate-limit";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5, total: 30 });
const MAX_BODY = 20_000;
const MAX_LEN = { name: 80, email: 254, message: 5000 };

export async function POST(req: Request) {
    if (process.env.DISABLE_CONTACT === "1") return NextResponse.json({ error: "Temporarily unavailable." }, { status: 503 });
    if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    try {
        const limit = limiter.check(clientIp(req));
        if (!limit.ok) {
            return NextResponse.json(
                { error: "Too many requests. Please try again later." },
                { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
            );
        }

        if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
            return NextResponse.json({ error: "Expected JSON." }, { status: 415 });
        }
        const raw = await readLimited(req, MAX_BODY);
        if (raw === null) {
            return NextResponse.json({ error: "Message is too long." }, { status: 413 });
        }

        let parsed: unknown = null;
        try {
            parsed = JSON.parse(raw.toString("utf8"));
        } catch {
            return NextResponse.json({ error: "Invalid request." }, { status: 400 });
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return NextResponse.json({ error: "Invalid request." }, { status: 400 });
        }
        const body = parsed as Record<string, unknown>;

        const name = typeof body.name === "string" ? body.name.replace(/[\r\n]+/g, " ").trim() : "";
        const email = typeof body.email === "string" ? body.email.trim() : "";
        const message = typeof body.message === "string" ? body.message.trim() : "";
        const website = typeof body.website === "string" ? body.website.trim() : "";

        // honeypot: bots fill it so pretend it worked
        if (website) return NextResponse.json({ ok: true });

        if (!name || !email || !message) {
            return NextResponse.json({ error: "Please fill in all fields." }, { status: 400 });
        }
        if (name.length > MAX_LEN.name || email.length > MAX_LEN.email || message.length > MAX_LEN.message) {
            return NextResponse.json({ error: "One of the fields is too long." }, { status: 400 });
        }
        if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
            return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
        }

        const gmailUser = process.env.GMAIL_USER || process.env.SMTP_USER;
        const gmailPass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS;
        const toEmail = process.env.CONTACT_TO_EMAIL || gmailUser;

        if (!gmailUser || !gmailPass || !toEmail) {
            console.error("Missing email env vars: GMAIL_USER/GMAIL_APP_PASSWORD/CONTACT_TO_EMAIL");
            return NextResponse.json({ error: "Email service is not configured." }, { status: 500 });
        }

        const transporter = nodemailer.createTransport({
            service: "gmail",
            connectionTimeout: 8000,
            greetingTimeout: 8000,
            socketTimeout: 12000,
            disableFileAccess: true,
            disableUrlAccess: true,
            auth: {
                user: gmailUser,
                pass: gmailPass,
            },
        });

        await transporter.sendMail({
            from: { name: "DanEli Portfolio", address: gmailUser },
            replyTo: { name: "", address: email },
            to: toEmail,
            subject: "DanEli portfolio enquiry",
            text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
            html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
        });

        return NextResponse.json({ ok: true });
    } catch {
        console.error("[contact] delivery failed");
        return NextResponse.json({ error: "Failed to send message. Please try again later." }, { status: 500 });
    }
}

function escapeHtml(str: string) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
