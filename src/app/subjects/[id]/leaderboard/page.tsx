import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeaderboardService } from "@/api/leaderboardApi";
import { SubjectService } from "@/api/subjectApi";
import { StatusPage } from "@/app/components/statusPage";
import { EmptyState } from "@/components/common/emptyState";
import { Pagination } from "@/components/common/pagination";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";
import { toLeaderboardSummaryView, type LeaderboardSummaryView } from "@/lib/mappers/public";

export const metadata: Metadata = { title: "Subject leaderboard" };

const PAGE_SIZE = 20;

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string | string[] }>;
};

type SubjectLeaderboardView = { name: string; entries: LeaderboardSummaryView[]; totalPages: number };

/** `null` when the subject is archived (the backend still resolves it by id). */
async function loadLeaderboard(id: string, page: number): Promise<SubjectLeaderboardView | null> {
    const subject = await new SubjectService(serverAuthProvider).getSubjectById(id);
    if (subject.active === false) return null;
    // Read on every request (`cache: "no-store"` in the HAL client): after a test is withdrawn or
    // published again, the server recalculates the ranking and the page must show it as it is now.
    const result = await new LeaderboardService(serverAuthProvider).getSubjectLeaderboard(id, { page: page - 1, size: PAGE_SIZE });
    return { name: subject.name, entries: result.items.map(toLeaderboardSummaryView), totalPages: result.page.totalPages };
}

/**
 * FE-COM-06 / FE-COM-11: the subject ranking exactly as the backend calculates it. Only students'
 * results that currently count are in it: never custom tests, retakes, administrators or withdrawn tests.
 */
export default async function SubjectLeaderboardPage({ params, searchParams }: Props) {
    const { id } = await params;
    // The id goes into a backend URL.
    if (!/^\d+$/.test(id)) notFound();
    const { page: requested } = await searchParams;
    const page = typeof requested === "string" && /^\d{1,9}$/.test(requested) ? Math.max(Number(requested), 1) : 1;

    const href = (target: number) => `/subjects/${id}/leaderboard${target > 1 ? `?page=${target}` : ""}`;
    const result = await loadOnServer(href(page), () => loadLeaderboard(id, page));
    if (!result.ok) return result.fallback;
    if (!result.data) {
        return (
            <StatusPage title="Subject not available" message="This subject has been archived.">
                <Link href="/subjects" className="text-cyan-arcade underline underline-offset-4">
                    Back to subjects
                </Link>
            </StatusPage>
        );
    }
    const { name, entries, totalPages } = result.data;

    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
            <Link href={`/subjects/${id}`} className="w-fit text-cyan-arcade underline underline-offset-4 [overflow-wrap:anywhere]">
                ← {name}
            </Link>

            <header className="flex flex-col gap-3">
                <h1>Leaderboard</h1>
                <p className="text-2xl [overflow-wrap:anywhere]">{name}</p>
                <p className="text-text-2">
                    Only results that currently count are ranked: withdrawn tests, retakes and custom tests never add points.
                </p>
                <Link href="/ranking-criteria" className={buttonVariants({ variant: "link", className: "w-fit px-0" })}>
                    How rankings work
                </Link>
            </header>

            {entries.length === 0 ? (
                <EmptyState
                    title={page > 1 ? "No entries on this page" : "No rankings yet"}
                    description={page > 1 ? "This page of the leaderboard is empty." : "Submit an official test of this subject to enter the leaderboard."}
                    action={page > 1 && <Link href={href(1)} className={buttonVariants({ variant: "outline" })}>Go to the first page</Link>}
                />
            ) : (
                <table className="px-dim w-full table-fixed border-collapse bg-surface-1">
                    <caption className="sr-only">Subject leaderboard of {name}</caption>
                    <thead>
                        <tr className="text-left font-pixel text-[0.625rem] uppercase tracking-[1px] text-text-2">
                            <th scope="col" className="w-20 px-3 py-3">Position</th>
                            <th scope="col" className="px-3 py-3">Student</th>
                            <th scope="col" className="w-24 px-3 py-3 text-right">Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((entry, index) => (
                            <tr key={`${entry.position}-${entry.username}-${index}`} className="border-t-2 border-edge">
                                <td className="px-3 py-2 font-mono tabular-nums text-yellow-arcade">#{entry.position}</td>
                                <th scope="row" className="px-3 py-2 text-left font-normal [overflow-wrap:anywhere]">{entry.username}</th>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">{entry.score}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <Pagination page={page} totalPages={totalPages} hrefForPage={href}/>
        </main>
    );
}
