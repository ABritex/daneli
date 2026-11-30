import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });
const MAX_BODY = 20_000;
const MAX_LEN = { name: 80, email: 254, message: 5000 };

export async function POST(req: Request) {
    try {
        const limit = limiter.check(clientIp(req));
        if (!limit.ok) {
            return NextResponse.json(
                { error: "Too many requests. Please try again later." },
                { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
            );
        }

        const raw = await req.text().catch(() => "");
        if (raw.length > MAX_BODY) {
            return NextResponse.json({ error: "Message is too long." }, { status: 413 });
        }

        let parsed: unknown = null;
        try {
            parsed = JSON.parse(raw);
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
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
            auth: {
                user: gmailUser,
                pass: gmailPass,
            },
        });

        // keep user input out of the header
        const displayName = name.replace(/["<>]/g, "").trim() || "Website visitor";

        await transporter.sendMail({
            from: `"${displayName}" <${gmailUser}>`,
            replyTo: email,
            to: toEmail,
            subject: `Portfolio contact from ${displayName}`,
            text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
            html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
        });

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error("Contact form error:", err);
        return NextResponse.json({ error: "Failed to send message. Please try again later." }, { status: 500 });
    }
}

function escapeHtml(str: string) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
