import type { ResumeExperience } from "@/lib/db-content";
import { groupByPeriod } from "@/lib/resume-group";

type Props = { experiences: ResumeExperience[] };

export function ExperienceSection({ experiences }: Props) {
    if (experiences.length === 0) {
        return (
            <section className="mx-auto w-full max-w-7xl py-20 md:py-28">
                <div className="grid grid-cols-1 gap-10 border-t border-foreground/15 pt-10 md:grid-cols-12 md:gap-8">
                    <div className="md:col-span-3">
                        <h2 className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/45">01 — Experience</h2>
                    </div>
                    <div className="md:col-span-9">
                        <p className="text-sm text-foreground/50">No experience entries yet.</p>
                    </div>
                </div>
            </section>
        );
    }
    return (
        <section className="mx-auto w-full max-w-7xl py-20 md:py-28">
            <div className="grid grid-cols-1 gap-10 border-t border-foreground/15 pt-10 md:grid-cols-12 md:gap-8">
                <div className="md:col-span-3">
                    <h2 className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/45">01 — Experience</h2>
                </div>

                <div className="space-y-12 md:col-span-9">
                    {groupByPeriod(experiences).map((g) => (
                        <div key={g.period} className="grid grid-cols-1 gap-4 border-b border-foreground/10 pb-12 md:grid-cols-12 md:gap-8">
                            <div className="md:col-span-3">
                                <span className="text-base font-bold leading-[1.1] text-foreground/80 md:text-lg">{g.period}</span>
                            </div>
                            <div className="space-y-10 md:col-span-9">
                                {g.items.map((e, i) => (
                                    <div key={`${e.role}-${e.company}-${i}`}>
                                        <h3 className="font-monument text-[clamp(1.2rem,2.4vw,2rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.01em] text-foreground">{e.role}</h3>
                                        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/55">{e.company}</p>
                                        <ul className="mt-4 max-w-2xl list-disc space-y-1 pl-5 text-sm leading-relaxed text-foreground/70 md:text-base">
                                            {e.description
                                                .split(/\n+/)
                                                .filter(Boolean)
                                                .map((l, j) => (
                                                    <li key={j}>{l}</li>
                                                ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
