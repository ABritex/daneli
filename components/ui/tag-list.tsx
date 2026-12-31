import type { ReactNode } from "react";

type TagListProps = {
    tags: string[];
    as?: "div" | "p";
    className?: string;
    itemClassName?: string;
    separatorClassName?: string;
    renderTag?: (tag: string) => ReactNode;
    "data-meta"?: string;
    "data-reveal"?: string;
    "data-i"?: string;
};

export function TagList({ tags, as: Comp = "div", className, itemClassName = "flex items-center gap-2", separatorClassName, renderTag, ...rest }: TagListProps) {
    return (
        <Comp {...rest} className={className}>
            {tags.map((t, k) => (
                <span key={t} className={itemClassName}>
                    {k > 0 && <span className={separatorClassName}>•</span>}
                    {renderTag ? (
                        <span className="text-foreground font-bold">
                            {/* GSAP writes into its own element while React loads the animated label. */}
                            <span data-tag data-text={t} aria-hidden="true" className="peer" />
                            <span className="peer-[:not(:empty)]:sr-only">{renderTag(t)}</span>
                        </span>
                    ) : (
                        t
                    )}
                </span>
            ))}
        </Comp>
    );
}
