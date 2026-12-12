import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubjectService } from "@/api/subjectApi";
import { TestService } from "@/api/testApi";
import { StatusPage } from "@/app/components/statusPage";
import { EmptyState } from "@/components/common/emptyState";
import { Badge } from "@/components/ui/badge";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";
import { toSubjectTestView, type SubjectTestView } from "@/lib/mappers/public";
import { cn } from "@/lib/utils";
import type { Test, TestType } from "@/types/test";

export const metadata: Metadata = { title: "Subject" };

const PAGE_SIZE = 100;

type SubjectPageView = { name: string; description: string; tests: SubjectTestView[] };

/**
 * `null` when the subject is archived: the backend still resolves archived subjects by id
 * (their tests and leaderboards keep pointing at them), but they are not shown to anyone.
 */
async function loadSubject(id: string): Promise<SubjectPageView | null> {
    const subject = await new SubjectService(serverAuthProvider).getSubjectById(id);
    if (subject.active === false) return null;

    const service = new TestService(serverAuthProvider);
    const tests: Test[] = [];
    for (let page = 0; ; page++) {
        const result = await service.getPublicTestsBySubject(id, { page, size: PAGE_SIZE, sort: ["title,asc"] });
        tests.push(...result.items);
        if (page + 1 >= result.page.totalPages) break;
    }
    return { name: subject.name, description: subject.description ?? "", tests: tests.map(toSubjectTestView) };
}

const TYPE_BADGE: Record<TestType, { label: string; className: string }> = {
    OFFICIAL: { label: "Official", className: "bg-yellow-arcade text-ink-dark" },
    CUSTOM: { label: "Custom", className: "bg-cyan-arcade text-background" },
};

function TypeBadge({ type }: { type: TestType }) {
    const { label, className } = TYPE_BADGE[type];
    return <Badge variant="secondary" className={cn("font-pixel", className)}>{label}</Badge>;
}

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // The id goes into a backend URL.
    if (!/^\d+$/.test(id)) notFound();

    const result = await loadOnServer(`/subjects/${id}`, () => loadSubject(id));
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
    const subject = result.data;

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
            <Link href="/subjects" className="w-fit text-cyan-arcade underline underline-offset-4">
                ← All subjects
            </Link>

            <header className="flex flex-col gap-4">
                <h1>{subject.name}</h1>
                {subject.description && <p className="max-w-3xl text-text-2">{subject.description}</p>}
                <Link
                    href={`/subjects/${id}/leaderboard`}
                    className="px-btn w-fit bg-yellow-arcade px-4 py-3 font-pixel text-xs uppercase text-ink-dark"
                >
                    View leaderboard
                </Link>
            </header>

            <section aria-labelledby="published-tests" className="flex flex-col gap-4">
                <h2 id="published-tests">Published tests</h2>
                {subject.tests.length === 0 ? (
                    <EmptyState
                        title="No published tests yet"
                        description="This subject has no public tests for now. Check back later."
                    />
                ) : (
                    <ul aria-label="Published tests" className="flex flex-col gap-4 p-1">
                        {subject.tests.map((test, index) => (
                            <li
                                key={`${test.title}-${index}`}
                                className="px-dim flex flex-wrap items-center justify-between gap-3 bg-surface-1 p-4"
                            >
                                <div className="flex min-w-0 flex-col">
                                    {test.type === "CUSTOM" && test.href ? (
                                        <Link href={test.href} className="text-cyan-arcade underline underline-offset-4 [overflow-wrap:anywhere]">
                                            {test.title}
                                        </Link>
                                    ) : (
                                        <span className="[overflow-wrap:anywhere]">{test.title}</span>
                                    )}
                                    {test.year !== null && (
                                        <span className="font-mono text-base tabular-nums text-text-2">{test.year}</span>
                                    )}
                                </div>
                                <TypeBadge type={test.type}/>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}
