import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ReportStatus } from "@/types/report";
import type { TestStatus } from "@/types/test";

/** Visibility of a test: `isPublic ? "PUBLIC" : "PRIVATE"`. */
export type VisibilityStatus = "PUBLIC" | "PRIVATE";

export type StatusBadgeValue = TestStatus | VisibilityStatus | ReportStatus | "PUBLISHED_PUBLIC" | "PUBLISHED_PRIVATE";

// The text always says the status, so colour is never the only signal.
const STATUS: Record<StatusBadgeValue, { label: string; className: string }> = {
    DRAFT: { label: "Draft", className: "bg-edge text-foreground" },
    PUBLISHED: { label: "Published", className: "bg-green-arcade text-ink-dark" },
    PUBLISHED_PUBLIC: { label: "Published · Public", className: "bg-green-arcade text-ink-dark" },
    PUBLISHED_PRIVATE: { label: "Published · Private", className: "bg-cyan-arcade text-background" },
    WITHDRAWN: { label: "Withdrawn", className: "bg-destructive text-white" },
    PUBLIC: { label: "Public", className: "bg-cyan-arcade text-background" },
    PRIVATE: { label: "Private", className: "bg-edge-dim text-foreground" },
    PENDING: { label: "Pending", className: "bg-yellow-arcade text-ink-dark" },
    IN_REVIEW: { label: "In review", className: "bg-[#ff9d6b] text-ink-dark" },
    RESOLVED: { label: "Resolved", className: "bg-green-arcade text-ink-dark" },
    DISMISSED: { label: "Dismissed", className: "bg-edge text-foreground" },
};

export function statusLabel(status: StatusBadgeValue): string {
    return STATUS[status].label;
}

/** The same badge for a test status, its visibility and a report status. */
export function StatusBadge({ status, className }: { status: StatusBadgeValue; className?: string }) {
    const { label, className: colours } = STATUS[status];
    return <Badge variant="secondary" className={cn(colours, className)}>{label}</Badge>;
}
