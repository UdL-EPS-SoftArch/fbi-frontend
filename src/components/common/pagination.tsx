import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
    /** Current page, starting at 1 (Spring's `page.number` is zero-based: add 1). */
    page: number;
    totalPages: number;
    /** Link target of a page, e.g. `(p) => `/catalog?page=${p}``, so the page stays in the URL. */
    hrefForPage: (page: number) => string;
    className?: string;
};

/** The page numbers to show: first, last, and a window around the current page, with gaps as `null`. */
export function visiblePages(page: number, totalPages: number): (number | null)[] {
    const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
    const pages = [...wanted].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    const result: (number | null)[] = [];
    pages.forEach((p, index) => {
        if (index > 0 && p - pages[index - 1] > 1) result.push(null);
        result.push(p);
    });
    return result;
}

const control = buttonVariants({ variant: "outline", size: "sm" });

export function Pagination({ page, totalPages, hrefForPage, className }: Props) {
    if (totalPages <= 1) return null;
    const current = Math.min(Math.max(page, 1), totalPages);

    return (
        <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
            {current > 1 ? (
                <Link href={hrefForPage(current - 1)} className={control} rel="prev">
                    <ChevronLeft aria-hidden="true"/> Previous
                </Link>
            ) : (
                <span aria-disabled="true" className={cn(control, "pointer-events-none opacity-50")}>
                    <ChevronLeft aria-hidden="true"/> Previous
                </span>
            )}

            {/* On narrow screens the numbers give way to a short summary. */}
            <span className="text-sm text-muted-foreground sm:hidden">Page {current} of {totalPages}</span>
            <ul className="hidden items-center gap-1 sm:flex">
                {visiblePages(current, totalPages).map((p, index) => (
                    <li key={p ?? `gap-${index}`}>
                        {p === null ? (
                            <span aria-hidden="true" className="px-2 text-muted-foreground">…</span>
                        ) : (
                            <Link
                                href={hrefForPage(p)}
                                aria-label={`Page ${p}`}
                                aria-current={p === current ? "page" : undefined}
                                className={buttonVariants({ variant: p === current ? "default" : "ghost", size: "sm" })}
                            >
                                {p}
                            </Link>
                        )}
                    </li>
                ))}
            </ul>

            {current < totalPages ? (
                <Link href={hrefForPage(current + 1)} className={control} rel="next">
                    Next <ChevronRight aria-hidden="true"/>
                </Link>
            ) : (
                <span aria-disabled="true" className={cn(control, "pointer-events-none opacity-50")}>
                    Next <ChevronRight aria-hidden="true"/>
                </span>
            )}
        </nav>
    );
}
