import type { ResumeActivity, ResumeCertificate, ResumeEducation, ResumeExperience, ResumeProfile, ResumeProject, ResumeSkillGroup } from "@/lib/db-content";
import { groupByPeriod } from "@/lib/resume-group";

// everything the PDF needs. the page's `resume` prop already satisfies this (extra fields are fine)
export type ResumeData = {
    profile: ResumeProfile;
    experiences: ResumeExperience[];
    education: ResumeEducation[];
    skills: ResumeSkillGroup[];
    certificates: ResumeCertificate[];
    projects: ResumeProject[];
    activities: ResumeActivity[];
};

// react-pdf only reads jpg/png, and the admin photo can be webp/avif (or on another origin).
// draw it to a canvas and hand back a jpeg data url; null means "skip the photo"
async function fetchPhotoBlob(url: string): Promise<Blob> {
    // 1) direct. works for same-origin and for hosts that send CORS headers
    try {
        const res = await fetch(url);
        if (res.ok) return await res.blob();
    } catch {
        // CORS or network error: fall through to the proxy
    }
    // 2) same-origin proxy. this is what saves you when the image host has no CORS headers
    const res = await fetch(`/api/resume-photo?url=${encodeURIComponent(url)}`);
    if (!res.ok) throw new Error(`photo proxy ${res.status}`);
    return await res.blob();
}

async function decodeToCanvas(blob: Blob): Promise<{ source: CanvasImageSource; width: number; height: number }> {
    try {
        const bmp = await createImageBitmap(blob);
        return { source: bmp, width: bmp.width, height: bmp.height };
    } catch {
        // some browsers can't createImageBitmap every format (avif, svg): decode via <img> instead
        const objUrl = URL.createObjectURL(blob);
        try {
            const img = new window.Image();
            img.decoding = "async";
            img.src = objUrl;
            await img.decode();
            return { source: img, width: img.naturalWidth, height: img.naturalHeight };
        } finally {
            setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
        }
    }
}

async function photoToDataUrl(url: string): Promise<string | null> {
    try {
        const blob = await fetchPhotoBlob(url);
        const { source, width, height } = await decodeToCanvas(blob);
        if (!width || !height) throw new Error("photo has no size");
        const scale = Math.min(1, 600 / Math.max(width, height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no 2d context");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.9);
    } catch (err) {
        console.warn("[resume] photo skipped:", url, err);
        return null;
    }
}

const isHttp = (u: string) => /^https?:\/\//i.test(u.trim());
const isEmail = (e: string) => /^\S+@\S+\.\S+$/.test(e.trim());

const lines = (text: string) =>
    text
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);

// projects and activities share one section, so they get one list shape
type ProjectActivityItem = { kind: "project"; period?: string; data: ResumeProject } | { kind: "activity"; period?: string; data: ResumeActivity };

// builds the <Document>. layout copies the resume page: US Letter, 1in side margins,
// photo + name block, ruled section headings, year in a left column (one per year group),
// every entry of that year stacked on the right
export async function createResumeElement(resume: ResumeData, photo: string | null = null) {
    const { Document, Page, Text, View, Image, Link, StyleSheet, Font } = await import("@react-pdf/renderer");
    Font.registerHyphenationCallback((word) => [word]); // no mid-word breaks in justified bullets
    const p = resume.profile;

    const s = StyleSheet.create({
        page: { paddingTop: 72, paddingBottom: 60, paddingHorizontal: 72, fontFamily: "Helvetica", fontSize: 10.5, lineHeight: 1.25, color: "#000" },

        // header: photo left, name + contacts right, rule underneath
        header: { flexDirection: "row", alignItems: "center", paddingBottom: 30, borderBottomWidth: 1, borderBottomColor: "#000" },
        photo: { width: 100, height: 92, objectFit: "contain", marginLeft: 6, marginRight: 14 },
        headerText: { flex: 1, paddingLeft: 6 },
        name: { fontFamily: "Helvetica-Bold", fontSize: 16, marginBottom: 6 },
        subtitle: { fontSize: 10.5 },
        contact: { fontSize: 8, lineHeight: 1.2, marginTop: 1.5 },
        link: { color: "#0000ee", textDecoration: "underline" },

        // section heading with full-width rule
        h2Wrap: { marginTop: 22, borderBottomWidth: 1, borderBottomColor: "#000", paddingBottom: 1, marginBottom: 6 },
        h2: { fontFamily: "Helvetica-Bold", fontSize: 12 },
        about: { fontSize: 10.5 },

        // year group: period column + stacked items column
        entry: { flexDirection: "row", marginTop: 10 },
        period: { width: 113, paddingLeft: 5, fontFamily: "Helvetica-Bold", fontSize: 10.5 },
        body: { flex: 1, paddingRight: 4 },
        item: { marginTop: 10 },
        itemFirst: { marginTop: 0 },
        title: { fontFamily: "Helvetica-Bold", fontSize: 10.5 },
        titleLink: { color: "#3a7c8f", textDecoration: "underline" },
        sub: { fontFamily: "Helvetica-Oblique", fontSize: 9, marginTop: 1 },
        row: { flexDirection: "row", marginTop: 4 },
        bullet: { width: 12, fontSize: 9 },
        bulletText: { flex: 1, fontSize: 9, textAlign: "justify", lineHeight: 1.3 },
        small: { fontSize: 8.5, marginTop: 4 },

        // skills
        skillGroup: { marginTop: 8, paddingLeft: 6 },
        skillHead: { flexDirection: "row", alignItems: "center" },
        square: { width: 4, height: 4, backgroundColor: "#000", marginRight: 8, marginLeft: 1 },
        skillName: { fontFamily: "Helvetica-Bold", fontSize: 10 },
        skillItem: { flexDirection: "row", marginLeft: 22, marginTop: 3 },
        circle: { width: 14, fontSize: 10 },
        skillText: { flex: 1, fontSize: 10 },
    });

    const Bullets = ({ text }: { text: string }) => (
        <>
            {lines(text).map((l, i) => (
                <View key={i} style={s.row}>
                    <Text style={s.bullet}>•</Text>
                    <Text style={s.bulletText}>{l}</Text>
                </View>
            ))}
        </>
    );

    // heading + rule, kept together with the first entry below it
    const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
        <View>
            <View style={s.h2Wrap} minPresenceAhead={70}>
                <Text style={s.h2}>{title}</Text>
            </View>
            {children}
        </View>
    );

    // one row per period. every item sharing that period is stacked in the right column,
    // in admin order. each item is unbreakable, the group itself can split across pages
    const Grouped = <T extends { period?: string | null }>({ items, render }: { items: T[]; render: (x: T) => React.ReactNode }) => (
        <>
            {groupByPeriod(items).map((g) => (
                <View key={g.period || "no-period"} style={s.entry}>
                    <Text style={s.period}>{g.period}</Text>
                    <View style={s.body}>
                        {g.items.map((x, i) => (
                            <View key={i} style={i === 0 ? s.itemFirst : s.item} wrap={false}>
                                {render(x)}
                            </View>
                        ))}
                    </View>
                </View>
            ))}
        </>
    );

    const projectActivityItems: ProjectActivityItem[] = [
        ...resume.projects.map((data) => ({ kind: "project" as const, period: data.period, data })),
        ...resume.activities.map((data) => ({ kind: "activity" as const, period: data.period, data })),
    ];

    return (
        <Document title={`${p.name || "Resume"} — Resume`} author={p.name || undefined}>
            <Page size="LETTER" style={s.page}>
                <View style={s.header}>
                    {photo ? (
                        // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
                        <Image src={photo} style={s.photo} />
                    ) : null}
                    <View style={[s.headerText, photo ? {} : { paddingLeft: 0 }]}>
                        <Text style={s.name}>{p.name || "Resume"}</Text>
                        {p.title ? <Text style={s.subtitle}>{p.title}</Text> : null}
                        {p.phone ? <Text style={s.contact}>{p.phone}</Text> : null}
                        {p.email ? (
                            <Text style={s.contact}>
                                {isEmail(p.email) ? (
                                    <Link src={`mailto:${p.email.trim()}`} style={s.link}>
                                        {p.email}
                                    </Link>
                                ) : (
                                    p.email
                                )}
                            </Text>
                        ) : null}
                        {p.website ? (
                            <Text style={s.contact}>
                                {isHttp(p.website) ? (
                                    <Link src={p.website.trim()} style={s.link}>
                                        {p.website}
                                    </Link>
                                ) : (
                                    p.website
                                )}
                            </Text>
                        ) : null}
                        {p.location ? <Text style={s.contact}>{p.location}</Text> : null}
                    </View>
                </View>

                {p.about ? (
                    <Section title="About Me">
                        <Text style={s.about}>{p.about}</Text>
                    </Section>
                ) : null}

                {resume.education.length > 0 ? (
                    <Section title="Education">
                        <Grouped
                            items={resume.education}
                            render={(e) => (
                                <>
                                    <Text style={s.title}>{e.degree}</Text>
                                    {e.school ? <Text style={s.sub}>{e.school}</Text> : null}
                                    {e.description ? <Bullets text={e.description} /> : null}
                                </>
                            )}
                        />
                    </Section>
                ) : null}

                {resume.experiences.length > 0 ? (
                    <Section title="Work Experiences">
                        <Grouped
                            items={resume.experiences}
                            render={(e) => (
                                <>
                                    <Text style={s.title}>{e.role}</Text>
                                    {e.company ? <Text style={s.sub}>{e.company}</Text> : null}
                                    {e.description ? <Bullets text={e.description} /> : null}
                                </>
                            )}
                        />
                    </Section>
                ) : null}

                {projectActivityItems.length > 0 ? (
                    <Section title="Projects & Activities">
                        <Grouped
                            items={projectActivityItems}
                            render={(item) =>
                                item.kind === "project" ? (
                                    <>
                                        <Text style={s.title}>
                                            {item.data.link && isHttp(item.data.link) ? (
                                                <Link src={item.data.link.trim()} style={s.titleLink}>
                                                    {item.data.title}
                                                </Link>
                                            ) : (
                                                item.data.title
                                            )}
                                        </Text>
                                        {item.data.role ? <Text style={s.sub}>{item.data.role}</Text> : null}
                                        {item.data.description ? <Bullets text={item.data.description} /> : null}
                                        {item.data.tags.length > 0 ? <Text style={s.small}>{item.data.tags.join("  •  ")}</Text> : null}
                                        {item.data.link && !isHttp(item.data.link) ? <Text style={s.small}>{item.data.link}</Text> : null}
                                    </>
                                ) : (
                                    <>
                                        <Text style={s.title}>{item.data.title}</Text>
                                        {item.data.organization ? <Text style={s.sub}>{item.data.organization}</Text> : null}
                                        {item.data.description ? <Bullets text={item.data.description} /> : null}
                                    </>
                                )
                            }
                        />
                    </Section>
                ) : null}

                {resume.skills.length > 0 ? (
                    <Section title="Skills">
                        {resume.skills.map((g) => (
                            <View key={g.category} style={s.skillGroup} wrap={false}>
                                <View style={s.skillHead}>
                                    <View style={s.square} />
                                    <Text style={s.skillName}>{g.category}</Text>
                                </View>
                                {g.items.map((item) => (
                                    <View key={item} style={s.skillItem}>
                                        <Text style={s.circle}>o</Text>
                                        <Text style={s.skillText}>{item}</Text>
                                    </View>
                                ))}
                            </View>
                        ))}
                    </Section>
                ) : null}

                {resume.certificates.length > 0 ? (
                    <Section title="Certificates">
                        <Grouped
                            items={resume.certificates.map((c) => ({ ...c, period: c.date }))}
                            render={(c) => (
                                <>
                                    <Text style={s.title}>
                                        {c.url && isHttp(c.url) ? (
                                            <Link src={c.url.trim()} style={s.titleLink}>
                                                {c.title}
                                            </Link>
                                        ) : (
                                            c.title
                                        )}
                                    </Text>
                                    {c.issuer ? <Text style={s.sub}>{c.issuer}</Text> : null}
                                </>
                            )}
                        />
                    </Section>
                ) : null}
            </Page>
        </Document>
    );
}

export async function buildResumePdf(resume: ResumeData): Promise<Blob> {
    const [{ pdf }, photo] = await Promise.all([import("@react-pdf/renderer"), resume.profile.photoUrl ? photoToDataUrl(resume.profile.photoUrl) : Promise.resolve(null)]);
    return pdf(await createResumeElement(resume, photo)).toBlob();
}
