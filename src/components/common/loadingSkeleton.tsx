import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Props = {
    /** `text`: lines of text. `card`: a block with a title. `list`: rows with an avatar. */
    variant?: "text" | "card" | "list";
    /** How many lines, cards or rows. */
    count?: number;
    /** Announced to screen readers while loading. */
    label?: string;
    className?: string;
};

/** Placeholder shapes while content loads; announced as a single "Loading…" status. */
export function LoadingSkeleton({ variant = "text", count = 3, label = "Loading…", className }: Props) {
    const items = Array.from({ length: count }, (_, index) => index);

    return (
        <div role="status" aria-busy="true" className={cn("w-full", className)}>
            <span className="sr-only">{label}</span>
            <div aria-hidden="true" className={cn("grid gap-3", variant === "card" && "sm:grid-cols-2")}>
                {items.map((index) => {
                    if (variant === "card") {
                        return (
                            <div key={index} className="grid gap-3 rounded-lg border p-4">
                                <Skeleton className="h-5 w-2/3"/>
                                <Skeleton className="h-4 w-full"/>
                                <Skeleton className="h-4 w-4/5"/>
                            </div>
                        );
                    }
                    if (variant === "list") {
                        return (
                            <div key={index} className="flex items-center gap-3">
                                <Skeleton className="size-10 shrink-0 rounded-full"/>
                                <div className="grid flex-1 gap-2">
                                    <Skeleton className="h-4 w-1/2"/>
                                    <Skeleton className="h-3 w-3/4"/>
                                </div>
                            </div>
                        );
                    }
                    return <Skeleton key={index} className={cn("h-4", index === count - 1 ? "w-2/3" : "w-full")}/>;
                })}
            </div>
        </div>
    );
}
