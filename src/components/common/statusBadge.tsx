import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ReportStatus } from "@/types/report";
import type { TestStatus } from "@/types/test";

/** Visibility of a test: `isPublic ? "PUBLIC" : "PRIVATE"`. */
export type VisibilityStatus = "PUBLIC" | "PRIVATE";

export type StatusBadgeValue = TestStatus | VisibilityStatus | ReportStatus;

// The text always says the status, so colour is never the only signal.
const STATUS: Record<StatusBadgeValue, { label: string; className: string }> = {
    DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100" },
    PUBLISHED: { label: "Published", className: "bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100" },
    WITHDRAWN: { label: "Withdrawn", className: "bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100" },
    PUBLIC: { label: "Public", className: "bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100" },
    PRIVATE: { label: "Private", className: "bg-zinc-200 text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100" },
    PENDING: { label: "Pending", className: "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100" },
    IN_REVIEW: { label: "In review", className: "bg-violet-100 text-violet-900 dark:bg-violet-900 dark:text-violet-100" },
    RESOLVED: { label: "Resolved", className: "bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100" },
    DISMISSED: { label: "Dismissed", className: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100" },
};

export function statusLabel(status: StatusBadgeValue): string {
    return STATUS[status].label;
}

/** The same badge for a test status, its visibility and a report status. */
export function StatusBadge({ status, className }: { status: StatusBadgeValue; className?: string }) {
    const { label, className: colours } = STATUS[status];
    return <Badge variant="secondary" className={cn(colours, className)}>{label}</Badge>;
}
