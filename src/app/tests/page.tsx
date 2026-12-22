import type { Metadata } from "next";
import Link from "next/link";
import { readPages } from "@/api/halService";
import { SubjectService } from "@/api/subjectApi";
import { TestService } from "@/api/testApi";
import { AccountRequiredDialog } from "@/components/common/accountRequiredDialog";
import { EmptyState } from "@/components/common/emptyState";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { getOptionalUser } from "@/lib/guards";
import {
    type CatalogFilters, type CatalogSearchParams, catalogHref, hasCatalogFilters, parseCatalogFilters,
} from "@/lib/catalogFilters";
import { loadOnServer } from "@/lib/loadOnServer";
import { toCatalogTestView, type CatalogTestView } from "@/lib/mappers/public";
import { cn } from "@/lib/utils";
import type { TestType } from "@/types/test";
import { CatalogFilterBar } from "./catalogFilterBar";

export const metadata: Metadata = { title: "Test catalog" };

/** Tests per page: rows of three on wide screens. */
const PAGE_SIZE = 12;

type Props = { searchParams: Promise<CatalogSearchParams> };

const TYPE_BADGE: Record<TestType, { label: string; className: string }> = {
    OFFICIAL: { label: "Official", className: "bg-yellow-arcade text-ink-dark" },
    CUSTOM: { label: "Custom", className: "bg-cyan-arcade text-background" },
};

/** `?page=` counts from 1; anything else means the first page. */
function pageNumber(value: string | string[] | undefined): number {
    const page = typeof value === "string" && /^\d{1,9}$/.test(value) ? Number(value) : 1;
    return page >= 1 ? page : 1;
}

type CatalogData = { tests: CatalogTestView[]; totalPages: number; subjects: { id: string; name: string }[] };

/** Active subjects, by name, for the subject filter. */
async function loadSubjectChoices() {
    const service = new SubjectService(serverAuthProvider);
    const choices: { id: string; name: string }[] = [];
    for await (const items of readPages(page => service.getSubjects({ page, size: 100, sort: ["name,asc"] }))) {
        for (const subject of items) {
            if (subject.active !== false) {
                choices.push({ id: subject.link("self").href.split("/").at(-1)!, name: subject.name });
            }
        }
    }
    return choices;
}

async function loadCatalog(filters: CatalogFilters, page: number): Promise<CatalogData> {
    // The backend's catalog queries only return published public tests and apply every filter.
    const [result, subjects] = await Promise.all([
        new TestService(serverAuthProvider).getCatalog({
            text: filters.q || undefined,
            subject: filters.subject ? `/subjects/${filters.subject}` : undefined,
            type: filters.type || undefined,
            difficulty: filters.difficulty || undefined,
            tags: filters.tags,
            popular: filters.sort === "popular",
        }, { page: page - 1, size: PAGE_SIZE }),
        loadSubjectChoices(),
    ]);
    return { tests: result.items.map(toCatalogTestView), totalPages: result.page.totalPages, subjects };
}

function questions(count: number): string {
    return `${count} question${count === 1 ? "" : "s"}`;
}

/** The public test catalog (FE-COM-03) with search and filters (FE-COM-04), open to visitors too. */
export default async function CatalogPage({ searchParams }: Props) {
    const params = await searchParams;
    const filters = parseCatalogFilters(params);
    const filtered = hasCatalogFilters(filters);
    const page = pageNumber(params.page);
    const result = await loadOnServer(catalogHref(filters, page), () => loadCatalog(filters, page));
    if (!result.ok) return result.fallback;
    const { tests, totalPages, subjects } = result.data;
    const user = await getOptionalUser();

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-3">
                <h1>Test catalog</h1>
                <p className="max-w-2xl text-text-2">Every published public test. Search by title and combine filters.</p>
                {user ? (
                    <Button asChild variant="primary" className="w-fit"><Link href="/my-tests/new">Create test</Link></Button>
                ) : (
                    <AccountRequiredDialog actionLabel="Create test" returnTo="/my-tests/new" variant="primary" size="default"/>
                )}
            </header>

            {/* Keyed by the URL, so the fields follow it when "Clear filters" or the browser's back button change it. */}
            <CatalogFilterBar key={catalogHref(filters)} filters={filters} subjects={subjects}/>

            {tests.length === 0 && filtered ? (
                <EmptyState
                    title="No tests match"
                    description="Try another keyword or fewer filters."
                    action={<Button asChild variant="outline"><Link href="/tests">Clear filters</Link></Button>}
                />
            ) : tests.length === 0 ? (
                <EmptyState
                    title="No tests to show"
                    description={page > 1 ? "There are no tests on this page." : "Published tests will appear here."}
                    action={page > 1 && (
                        <Link href={catalogHref(filters)} className="text-cyan-arcade underline underline-offset-4">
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
                <Pagination page={page} totalPages={totalPages} hrefForPage={next => catalogHref(filters, next)}/>
            )}
        </main>
    );
}
