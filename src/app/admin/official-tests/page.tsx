import Link from "next/link";
import { notFound } from "next/navigation";
import type { Resource } from "halfred";
import { SubjectService } from "@/api/subjectApi";
import { TestService } from "@/api/testApi";
import { EmptyState } from "@/components/common/emptyState";
import { Pagination } from "@/components/common/pagination";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { OfficialTestCard } from "./officialTestCard";

const path = "/admin/official-tests";
const pageSize = 20;

type Props = { searchParams: Promise<{ subject?: string | string[]; page?: string | string[] }> };

function pageIndex(value: string | string[] | undefined) {
    const page = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 1;
    return page > 0 && page <= 2_147_483_647 ? page - 1 : 0;
}

function resourceId(resource: Resource) {
    const href = resource.link("self").href;
    return href.slice(href.lastIndexOf("/") + 1);
}

export default async function OfficialTestsPage({ searchParams }: Props) {
    await requireAdmin();
    const { subject, page } = await searchParams;
    const subjects = new SubjectService(serverAuthProvider);
    const params = { page: pageIndex(page), size: pageSize };

    if (subject !== undefined) {
        if (typeof subject !== "string" || !/^\d+$/.test(subject)) notFound();

        const result = await loadOnServer(path, async () => {
            const selected = await subjects.getSubjectById(subject);
            const tests = await new TestService(serverAuthProvider).getOfficialTestsBySubject(selected, params);
            return { selected, tests };
        });
        if (!result.ok) return result.fallback;
        const { selected, tests } = result.data;

        return (
            <div className="grid gap-6">
                <h1>Official tests</h1>
                <Link className="justify-self-start underline" href={path}>Choose another subject</Link>
                <Link className={buttonVariants({ className: "justify-self-start" })} href={`${path}/new?subject=${subject}`}>
                    New official test
                </Link>
                <h2 className="break-words">{selected.name}</h2>
                {tests.items.length === 0 && <EmptyState title="No official tests on this page"/>}
                <div className="grid gap-4">
                    {tests.items.map(test => (
                        <OfficialTestCard key={resourceId(test)} id={resourceId(test)} title={test.title} status={test.status}/>
                    ))}
                </div>
                <Pagination
                    page={tests.page.number + 1}
                    totalPages={tests.page.totalPages}
                    hrefForPage={next => `${path}?subject=${subject}&page=${next}`}
                />
            </div>
        );
    }

    const result = await loadOnServer(path, () => subjects.getSubjects({ ...params, sort: ["id,desc"] }));
    if (!result.ok) return result.fallback;
    const { items, page: subjectPage } = result.data;

    return (
        <div className="grid gap-6">
            <h1>Official tests</h1>
            <Link className={buttonVariants({ className: "justify-self-start" })} href={`${path}/new`}>New official test</Link>
            <h2>Choose a subject</h2>
            {items.length > 0 ? (
                <ul className="grid gap-2">
                    {items.map(item => {
                        const id = resourceId(item);
                        return (
                            <li key={id}>
                                <Link
                                    className="block break-words border-2 border-edge bg-card px-4 py-3 underline hover:bg-accent"
                                    href={`${path}?subject=${id}`}
                                >
                                    {item.name}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            ) : <EmptyState title="No subjects on this page"/>}
            <Pagination page={subjectPage.number + 1} totalPages={subjectPage.totalPages} hrefForPage={next => `${path}?page=${next}`}/>
        </div>
    );
}
