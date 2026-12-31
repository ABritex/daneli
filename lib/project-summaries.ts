import type { Work } from "@/features/works/data";
import { siteConfig } from "@/lib/site";

const summaries: Record<string, string> = {
    "snickers-commercial": "For a student Snickers commercial, DanEli combined live action with 3D motion design, simulated a caramel drip in Chaos Phoenix and rendered in V-Ray.",
    "apple-of-my-eye": "Elijah Daniel Reyes led the student animation Apple of My Eye, assembling 3D scenes, texturing the worm character and composing shots in Maya.",
    "itsy-bitsy-spider": "DanEli animated Itsy Bitsy Spider in 3D, testing rigs and fur, simulating water in Chaos Phoenix and rendering the short in V-Ray.",
    "just-a-keyboard": "A 40-second keyboard commercial by DanEli. See the Maya MASH animation tests, Substance Painter textures and V-Ray renders behind the product shots.",
    kapeholic: "For the Kapeholic coffee ad, DanEli used Maya MASH to animate coffee beans and Chaos Phoenix to test liquid effects for the product shots.",
    "car-chase": "DanEli built a 3D car chase from scratch, modeling in Autodesk Maya, texturing in Substance Painter and Photoshop, and rendering in Arnold.",
    "grant-moving-on-short-lyric-video": "Watch DanEli’s short lyric video for Grant’s “Moving On,” a 2025 motion graphics project edited by Elijah Daniel V. Reyes.",
    practices: "Elijah Daniel Reyes co-directed, shot, edited and acted in Practices, a 2025 student film that earned multiple awards at its class screening.",
    crafted: "For the Crafted Exhibit video, Elijah Daniel Reyes led camera work, helped grade the footage and wrote a Python script to process over 1,000 4K clips.",
};

export function projectSummary(slug: string, work: Work) {
    const summary = Object.hasOwn(summaries, slug) ? summaries[slug] : work.description.trim();
    const description = summary || `${work.name} by ${siteConfig.creator}. ${work.tags.join(", ")}.`;
    return description.length <= 160 ? description : description.slice(0, 157).replace(/\s+\S*$/, "") + "…";
}
