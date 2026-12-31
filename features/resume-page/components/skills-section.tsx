import type { ResumeSkillGroup } from "@/lib/db-content";

type Props = { skills: ResumeSkillGroup[] };

export function SkillsSection({ skills }: Props) {
    if (skills.length === 0) {
        return (
            <section className="mx-auto w-full max-w-7xl py-20 md:py-28">
                <div className="grid grid-cols-1 gap-10 border-t border-foreground/15 pt-10 md:grid-cols-12 md:gap-8">
                    <div className="md:col-span-3">
                        <h2 className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/45">02 — Skills</h2>
                    </div>
                    <div className="md:col-span-9">
                        <p className="text-sm text-foreground/50">No skills added yet.</p>
                    </div>
                </div>
            </section>
        );
    }
    return (
        <section className="mx-auto w-full max-w-7xl py-20 md:py-28">
            <div className="grid grid-cols-1 gap-10 border-t border-foreground/15 pt-10 md:grid-cols-12 md:gap-8">
                <div className="md:col-span-3">
                    <h2 className="font-screener text-[10px] uppercase tracking-[0.32em] text-foreground/45">02 — Skills</h2>
                </div>

                <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:col-span-9 md:grid-cols-3">
                    {skills.map((s) => (
                        <div key={s.category} className="border-t border-foreground/10 pt-5">
                            <h3 className="text-base font-bold leading-[1.1] text-foreground/80 md:text-lg">{s.category}</h3>
                            <ul className="mt-5 flex flex-wrap gap-2">
                                {s.items.map((item) => (
                                    <li key={item} className="border border-foreground/20 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] font-bold text-foreground/80">
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
