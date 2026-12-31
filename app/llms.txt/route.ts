import { workRights } from "@/lib/licensing";
import { getWorkSlug } from "@/features/works/data";
import { getWorks } from "@/lib/db-content";
import { projectSummary } from "@/lib/project-summaries";
import { absoluteUrl, siteConfig } from "@/lib/site";

export async function GET() {
    const works = await getWorks();
    const projects = works.flatMap((work) => {
        const slug = getWorkSlug(work);
        return slug ? [`- [${work.name}](${absoluteUrl(`/work/${slug}`)}) — ${projectSummary(slug, work)}`] : [];
    });
    const body = `# ${siteConfig.name}

> ${siteConfig.description}

## Portfolio
- [Home](${absoluteUrl("/")}) — Showreel, projects and services
- [Gallery](${absoluteUrl("/gallery")}) — Artwork, photography and video
- [Resume](${absoluteUrl("/resume")}) — Experience, skills and education
- [Contact](${absoluteUrl("/contact")}) — Commissions and collaborations

## Artwork and permissions
${workRights.collectionNotice()}
See each project for its credits. [Ask about reuse](${absoluteUrl("/contact")}).

## Selected work
${projects.join("\n")}
`;
    return new Response(body, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}
