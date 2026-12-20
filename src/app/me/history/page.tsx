import type { Metadata } from "next";
import Link from "next/link";
import { TestAttemptService } from "@/api/testAttemptApi";
import { EmptyState } from "@/components/common/emptyState";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { toHistoryRowView, toInProgressRowView, type HistoryRowView, type InProgressRowView } from "@/lib/mappers/history";
import { isAdmin } from "@/lib/roles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My history" };

const pageSize = 20;
const path = "/me/history";
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

type Props = { searchParams: Promise<{ page?: string | string[] }> };

const pageHref = (page: number) => (page > 1 ? `${path}?page=${page}` : path);

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
    return (
        <div className="flex flex-wrap items-baseline gap-x-1">
            <dt className="text-text-2">{label}</dt>{" "}
            <dd className={cn("font-mono tabular-nums", className)}>{value}</dd>
        </div>
    );
}

function HistoryRow({ row }: { row: HistoryRowView }) {
    return (
        <li className="px-dim flex min-w-0 flex-col gap-3 bg-surface-1 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                    <Link href={row.resultsHref} className="text-xl text-cyan-arcade underline-offset-4 hover:underline [overflow-wrap:anywhere]">
                        {row.testTitle}
                    </Link>
                    <p className="text-text-2 [overflow-wrap:anywhere]">{row.subjectName}</p>
                </div>
                <Badge
                    variant="secondary"
                    className={cn("font-pixel", row.type === "Official" ? "bg-yellow-arcade text-ink-dark" : "bg-cyan-arcade text-background")}
                >
                    {row.type}
                </Badge>
            </div>
            <dl className="flex flex-wrap gap-x-6 gap-y-1">
                <Stat label="Score" value={`${row.score} / ${row.maxScore ?? "–"}`} className="text-yellow-arcade"/>
                <Stat label="Correct" value={String(row.correct)} className="text-green-arcade"/>
                <Stat label="Incorrect" value={String(row.incorrect)} className="text-danger-text"/>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-text-2">
                {row.submittedAt
                    ? <time dateTime={row.submittedAt}>{dateFormat.format(new Date(row.submittedAt))}</time>
                    : <span>Date unavailable</span>}
                {row.withdrawn && <p className="text-danger-text">Test withdrawn – not counting</p>}
            </div>
        </li>
    );
}

function InProgress({ rows }: { rows: InProgressRowView[] }) {
    return (
        <section aria-labelledby="in-progress" className="flex flex-col gap-3">
            <h2 id="in-progress">In progress</h2>
            <p className="text-text-2">Not submitted yet: your answers are saved, so you can carry on where you left off.</p>
            <ul className="flex flex-col gap-3">
                {rows.map(row => (
                    <li key={row.key} className="px-dim flex flex-wrap items-center justify-between gap-3 bg-surface-1 p-4">
                        <div className="flex min-w-0 flex-col gap-1">
                            <p className="text-xl [overflow-wrap:anywhere]">{row.testTitle}</p>
                            {row.startedAt && (
                                <p className="text-sm text-text-2">
                                    Started <time dateTime={row.startedAt}>{dateFormat.format(new Date(row.startedAt))}</time>
                                </p>
                            )}
                        </div>
                        <Link href={row.continueHref} className={buttonVariants({ variant: "highlight", size: "sm" })}>
                            Continue
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** My submitted attempts, newest first (FE-EST-24). Filters belong to FE-EST-25. */
export default async function HistoryPage({ searchParams }: Props) {
    const { page: requestedPage } = await searchParams;
    const page = typeof requestedPage === "string" && /^\d{1,9}$/.test(requestedPage)
        ? Math.max(1, Number(requestedPage))
        : 1;
    const currentHref = pageHref(page);
    const result = await loadOnServer(currentHref, async () => {
        const user = await requireUser(currentHref);
        const attempts = new TestAttemptService(serverAuthProvider);
        const [history, inProgress] = await Promise.all([
            attempts.getMyHistory({ page: page - 1, size: pageSize }),
            // Shown on the first page only. Administrators' attempts are validation runs.
            page === 1 && !isAdmin(user) ? attempts.getMyAttemptsInProgress(user) : [],
        ]);
        return {
            rows: history.items.map(toHistoryRowView),
            inProgress: inProgress.map(toInProgressRowView).filter(row => row !== null),
            totalPages: history.page.totalPages,
        };
    });
    if (!result.ok) return result.fallback;
    const { rows, inProgress, totalPages } = result.data;

    return (
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-2">
                <h1>My history</h1>
                <p className="text-text-2">Your submitted attempts, newest first. Open one to see its results.</p>
            </header>
            {inProgress.length > 0 && <InProgress rows={inProgress}/>}
            {inProgress.length > 0 && <h2 id="submitted">Submitted</h2>}
            {rows.length > 0 ? (
                <>
                    <ul aria-label="Submitted attempts" className="flex flex-col gap-4">
                        {rows.map(row => <HistoryRow key={row.key} row={row}/>)}
                    </ul>
                    <Pagination page={page} totalPages={totalPages} hrefForPage={pageHref}/>
                </>
            ) : (
                <EmptyState
                    title={page > 1 ? "No attempts on this page" : "No attempts yet"}
                    description={page > 1 ? undefined : "When you submit a test, it will appear here."}
                    action={(
                        <Link href={page > 1 ? path : "/tests"} className={buttonVariants({ variant: "outline" })}>
                            {page > 1 ? "Go to the first page" : "Browse the catalog"}
                        </Link>
                    )}
                />
            )}
        </main>
    );
}
