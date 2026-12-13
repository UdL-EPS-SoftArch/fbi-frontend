"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Badge } from "@/components/ui/badge";

type SidebarSection = {
    slug: string;
    label: string;
    count?: number;
};

export function AdminSidebar({ sections }: { sections: SidebarSection[] }) {
    const selected = useSelectedLayoutSegment();

    return (
        <nav aria-label="Administration" className="self-start border-4 border-edge-dim bg-surface-1 p-2 md:col-start-1 md:row-start-1">
            <ul className="grid gap-1">
                {sections.map(({ slug, label, count }) => (
                    <li key={slug}>
                        <Link
                            href={`/admin/${slug}`}
                            aria-label={count ? `${label}, ${count} pending` : undefined}
                            aria-current={selected === slug ? "page" : undefined}
                            className="flex min-h-11 items-center justify-between gap-2 px-3 text-cyan-arcade hover:bg-accent hover:text-yellow-arcade focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-accent aria-[current=page]:text-yellow-arcade"
                        >
                            {label}
                            {!!count && (
                                <Badge data-testid="pending-count">
                                    {count}
                                </Badge>
                            )}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
