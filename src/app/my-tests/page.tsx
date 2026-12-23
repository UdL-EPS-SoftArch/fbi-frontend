import type { Metadata } from "next";
import Link from "next/link";
import { TestService } from "@/api/testApi";
import { EmptyState } from "@/components/common/emptyState";
import { Pagination } from "@/components/common/pagination";
import { StatusBadge, statusLabel } from "@/components/common/statusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import type { MyTest, TestStatus } from "@/types/test";
import { TestVisibilitySwitch } from "./testVisibilitySwitch";

export const metadata: Metadata = { title: "My tests" };

const pageSize = 12;
const path = "/my-tests";
const statuses = ["DRAFT", "PUBLISHED", "WITHDRAWN"] as const satisfies readonly TestStatus[];
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

type Props = { searchParams: Promise<{ status?: string | string[]; page?: string | string[] }> };

function listHref(status?: TestStatus, page = 1) {
    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (page > 1) query.set("page", String(page));
    return query.size ? `${path}?${query}` : path;
}

function StatusFilters({ selected }: { selected?: TestStatus }) {
    return (
        <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
            {[undefined, ...statuses].map(status => (
                <Link
                    key={status ?? "all"}
                    href={listHref(status)}
                    aria-current={status === selected ? "page" : undefined}
                    className={buttonVariants({ variant: status === selected ? "default" : "outline", size: "sm" })}
                >
                    {status ? statusLabel(status) : "All"}
                </Link>
            ))}
        </nav>
    );
}

function MyTestCard({ test }: { test: MyTest }) {
    const { status, isPublic, updatedAt } = test;
    const badge = status === "PUBLISHED" ? (isPublic ? "PUBLISHED_PUBLIC" : "PUBLISHED_PRIVATE") : status;
    const editId = status === "WITHDRAWN" ? undefined : test.link("self").href.match(/\/tests\/(\d+)$/)?.[1];
    return (
        <li className="px-dim flex min-w-0 flex-col gap-4 bg-surface-1 p-5">
            <header className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="min-w-0 text-xl [overflow-wrap:anywhere]">{test.title}</h2>
                <span role="status"><StatusBadge status={badge}/></span>
            </header>
            <dl className="grid gap-2 text-sm text-text-2">
                <div className="flex min-w-0 flex-wrap gap-x-1">
                    <dt className="font-semibold">Subject:</dt>
                    <dd className="min-w-0 [overflow-wrap:anywhere]">{test.subjectName}</dd>
                </div>
                <div className="flex flex-wrap gap-x-1">
                    <dt className="font-semibold">Attempts:</dt>{" "}
                    <dd className="tabular-nums">{test.submittedAttemptCount}</dd>
                </div>
                <div className="flex flex-wrap gap-x-1">
                    <dt className="font-semibold">Last modified:</dt>
                    <dd>{updatedAt ? <time dateTime={updatedAt}>{dateFormat.format(new Date(updatedAt))}</time> : "Unavailable"}</dd>
                </div>
            </dl>
            {status === "PUBLISHED" && editId && (
                <TestVisibilitySwitch testId={editId} isPublic={isPublic}/>
            )}
            {editId && (
                <Button asChild size="sm" variant="outline" className="mt-auto self-start">
                    {status === "DRAFT"
                        ? <a href={`${path}/${editId}/edit`}>Edit</a>
                        : <Link href={`${path}/${editId}/edit`}>Edit</Link>}
                </Button>
            )}
        </li>
    );
}

export default async function MyTestsPage({ searchParams }: Props) {
    const { status, page: requestedPage } = await searchParams;
    const selected = statuses.find(value => value === status);
    const page = typeof requestedPage === "string" && /^\d{1,9}$/.test(requestedPage)
        ? Math.max(1, Number(requestedPage))
        : 1;
    const currentHref = listHref(selected, page);
    const result = await loadOnServer(currentHref, async () => {
        await requireUser(currentHref);
        return new TestService(serverAuthProvider).getMyTests(selected, {
            page: page - 1, size: pageSize, sort: ["updatedAt,desc", "id,desc"],
        });
    });
    if (!result.ok) return result.fallback;
    const { items, page: { totalPages } } = result.data;

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <h1>My tests</h1>
                <Button asChild><Link href={`${path}/new`}>Create custom test</Link></Button>
            </header>
            <StatusFilters selected={selected}/>
            {items.length > 0 ? (
                <>
                    <ul aria-label="My custom tests" className="grid gap-4 p-1 sm:grid-cols-2">
                        {items.map(test => <MyTestCard key={test.link("self").href} test={test}/>)}
                    </ul>
                    <Pagination page={page} totalPages={totalPages} hrefForPage={next => listHref(selected, next)}/>
                </>
            ) : (
                <EmptyState
                    title="No tests to show"
                    description={page > 1 ? "There are no tests on this page." : selected ? "No custom tests match this status." : "Your custom tests will appear here."}
                    action={page > 1 && <Link href={listHref(selected)} className={buttonVariants({ variant: "outline" })}>Go to the first page</Link>}
                />
            )}
        </main>
    );
}
