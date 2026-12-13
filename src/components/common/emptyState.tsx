import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
    title: string;
    description?: string;
    /** Optional next step, e.g. a button or link. */
    action?: ReactNode;
    className?: string;
};

/** Shown instead of a list or table when there is nothing to show yet. */
export function EmptyState({ title, description, action, className }: Props) {
    return (
        <section
            aria-label={title}
            className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-12 text-center", className)}
        >
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
            {action}
        </section>
    );
}
