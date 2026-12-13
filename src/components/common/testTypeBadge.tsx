import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TestType } from "@/types/test";

const TYPE_BADGE: Record<TestType, { label: string; className: string }> = {
    OFFICIAL: { label: "Official", className: "bg-yellow-arcade text-ink-dark" },
    CUSTOM: { label: "Custom", className: "bg-cyan-arcade text-background" },
};

/** The Official/Custom badge of a test. */
export function TestTypeBadge({ type }: { type: TestType }) {
    const { label, className } = TYPE_BADGE[type];
    return <Badge variant="secondary" className={cn("font-pixel", className)}>{label}</Badge>;
}
