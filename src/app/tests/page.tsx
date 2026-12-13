import type { Metadata } from "next";
import Link from "next/link";
import { TestService } from "@/api/testApi";
import { EmptyState } from "@/components/common/emptyState";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";
import { toCatalogTestView, type CatalogTestView } from "@/lib/mappers/public";
import { cn } from "@/lib/utils";
import type { TestType } from "@/types/test";

export const metadata: Metadata = { title: "Test catalog" };

/** Tests per page: rows of three on wide screens. */
const PAGE_SIZE = 12;

type Props = { searchParams: Promise<{ page?: string | string[] }> };

const TYPE_BADGE: Record<TestType, { label: string; className: string }> = {
    OFFICIAL: { label: "Official", className: "bg-yellow-arcade text-ink-dark" },
    CUSTOM: { label: "Custom", className: "bg-cyan-arcade text-background" },
};

/** `?page=` counts from 1; anything else means the first page. */
function pageNumber(value: string | string[] | undefined): number {
    const page = typeof value === "string" && /^\d{1,9}$/.test(value) ? Number(value) : 1;
    return page >= 1 ? page : 1;
}

async function loadCatalog(page: number): Promise<{ tests: CatalogTestView[]; totalPages: number }> {
    // The backend's catalog query only returns published public tests: nothing is filtered here.
    const result = await new TestService(serverAuthProvider).getCatalog({ page: page - 1, size: PAGE_SIZE });
    return { tests: result.items.map(toCatalogTestView), totalPages: result.page.totalPages };
}

function questions(count: number): string {
    return `${count} question${count === 1 ? "" : "s"}`;
}

/** The public test catalog (FE-COM-03), open to visitors too. */
export default async function CatalogPage({ searchParams }: Props) {
    const page = pageNumber((await searchParams).page);
    const result = await loadOnServer(page === 1 ? "/tests" : `/tests?page=${page}`, () => loadCatalog(page));
    if (!result.ok) return result.fallback;
    const { tests, totalPages } = result.data;

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-3">
                <h1>Test catalog</h1>
                <p className="max-w-2xl text-text-2">Every published public test, newest first.</p>
            </header>

            {tests.length === 0 ? (
                <EmptyState
                    title="No tests to show"
                    description={page > 1 ? "There are no tests on this page." : "Published tests will appear here."}
                    action={page > 1 && (
                        <Link href="/tests" className="text-cyan-arcade underline underline-offset-4">
                            Go to the first page
                        </Link>
                    )}
                />
            ) : (
                <ul aria-label="Tests" className="grid gap-6 p-1 sm:grid-cols-2 lg:grid-cols-3">
                    {tests.map(test => (
                        <li key={test.href} className="px-dim flex flex-col gap-3 bg-surface-1 p-5">
                            <Badge
                                variant="secondary"
                                className={cn("w-fit font-pixel", TYPE_BADGE[test.type].className)}
                            >
                                {TYPE_BADGE[test.type].label}
                            </Badge>
                            <h2 className="text-xl [overflow-wrap:anywhere]">
                                <Link
                                    href={test.href}
                                    className="text-cyan-arcade underline-offset-4 hover:underline focus-visible:underline"
                                >
                                    {test.title}
                                </Link>
                            </h2>
                            <dl className="flex flex-wrap gap-x-4 gap-y-1 text-text-2">
                                <div className="flex gap-1">
                                    <dt className="sr-only">Subject</dt>
                                    <dd className="[overflow-wrap:anywhere]">{test.subjectName}</dd>
                                </div>
                                <div className="flex gap-1">
                                    <dt className="sr-only">Questions</dt>
                                    <dd className="tabular-nums">{questions(test.questionCount)}</dd>
                                </div>
                                {test.year !== null && (
                                    <div className="flex gap-1">
                                        <dt className="sr-only">Year</dt>
                                        <dd className="tabular-nums">{test.year}</dd>
                                    </div>
                                )}
                            </dl>
                        </li>
                    ))}
                </ul>
            )}

            {totalPages > 1 && page <= totalPages && (
                <Pagination page={page} totalPages={totalPages} hrefForPage={next => `/tests?page=${next}`}/>
            )}
        </main>
    );
}
