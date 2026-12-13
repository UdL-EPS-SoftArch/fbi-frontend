import Link from "next/link";
import { EmptyState } from "@/components/common/emptyState";
import { LoadingSkeleton } from "@/components/common/loadingSkeleton";
import { Pagination } from "@/components/common/pagination";
import { StatusBadge, type StatusBadgeValue } from "@/components/common/statusBadge";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ComponentsDemo } from "./componentsDemo";

const STATUSES: StatusBadgeValue[] = [
    "DRAFT", "PUBLISHED", "WITHDRAWN", "PUBLIC", "PRIVATE", "PENDING", "IN_REVIEW", "RESOLVED", "DISMISSED",
];
const TOTAL_PAGES = 12;

/** Non-linked diagnostic page used by the E2E suite to exercise the shared components. */
export default async function ComponentsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const requested = Number((await searchParams).page);
    const page = Number.isInteger(requested) && requested >= 1 ? Math.min(requested, TOTAL_PAGES) : 1;

    return (
        <main className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-8 sm:px-8">
            <h1 className="text-2xl font-semibold">Shared components</h1>

            <ComponentsDemo/>

            <section aria-labelledby="demo-badges" className="grid gap-3">
                <h2 id="demo-badges" className="text-lg font-semibold">Status badges</h2>
                <ul className="flex flex-wrap gap-2">
                    {STATUSES.map((status) => <li key={status}><StatusBadge status={status}/></li>)}
                </ul>
            </section>

            <section aria-labelledby="demo-table" className="grid gap-3">
                <h2 id="demo-table" className="text-lg font-semibold">Table</h2>
                <Table>
                    <TableCaption>My tests</TableCaption>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell>Algorithms 2024</TableCell>
                            <TableCell><StatusBadge status="PUBLISHED"/></TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </section>

            <EmptyState
                title="No tests yet"
                description="Tests you create will show up here."
                action={<Link href="/dev/components" className="text-cyan-arcade underline">Create a test</Link>}
            />

            <section aria-labelledby="demo-loading" className="grid gap-3">
                <h2 id="demo-loading" className="text-lg font-semibold">Loading</h2>
                <LoadingSkeleton variant="list" count={2} label="Loading tests…"/>
            </section>

            <section aria-labelledby="demo-pagination" className="grid gap-3">
                <h2 id="demo-pagination" className="text-lg font-semibold">Pagination</h2>
                <p>Current page: <span data-testid="current-page">{page}</span></p>
                <Pagination page={page} totalPages={TOTAL_PAGES} hrefForPage={(p) => `/dev/components?page=${p}`}/>
            </section>
        </main>
    );
}
