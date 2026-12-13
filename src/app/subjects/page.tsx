import type { Metadata } from "next";
import Link from "next/link";
import { SubjectService } from "@/api/subjectApi";
import { EmptyState } from "@/components/common/emptyState";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";
import { toSubjectCardView, type SubjectCardView } from "@/lib/mappers/public";
import type { Subject } from "@/types/subject";

export const metadata: Metadata = { title: "Subjects" };

const PAGE_SIZE = 100;

/**
 * Every active subject, sorted by name. The backend also sends archived subjects to
 * administrators, so they are filtered out here as well.
 */
async function loadSubjects(): Promise<SubjectCardView[]> {
    const service = new SubjectService(serverAuthProvider);
    const subjects: Subject[] = [];
    for (let page = 0; ; page++) {
        const result = await service.getSubjects({ page, size: PAGE_SIZE, sort: ["name,asc"] });
        subjects.push(...result.items);
        if (page + 1 >= result.page.totalPages) break;
    }
    return subjects.filter(subject => subject.active !== false).map(toSubjectCardView);
}

function testCount(count: number): string {
    return `${count} published test${count === 1 ? "" : "s"}`;
}

export default async function SubjectsPage() {
    const result = await loadOnServer("/subjects", loadSubjects);
    if (!result.ok) return result.fallback;
    const subjects = result.data;

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-3">
                <h1>Subjects</h1>
                <p className="max-w-2xl text-text-2">
                    Each subject groups its tests and its leaderboard.
                </p>
            </header>

            {subjects.length === 0 ? (
                <EmptyState title="No subjects yet" description="Subjects will appear here once they are created."/>
            ) : (
                <ul aria-label="Subjects" className="grid gap-6 p-1 sm:grid-cols-2 lg:grid-cols-3">
                    {subjects.map(subject => (
                        <li key={subject.href} className="flex">
                            <Link
                                href={subject.href}
                                className="px-dim flex w-full flex-col gap-3 bg-surface-1 p-5 transition-colors hover:bg-edge focus-visible:bg-edge"
                            >
                                <h2 className="text-cyan-arcade">{subject.name}</h2>
                                {subject.description && (
                                    <p className="line-clamp-3 text-text-2">{subject.description}</p>
                                )}
                                <p className="mt-auto font-mono text-base tabular-nums text-yellow-arcade">
                                    {testCount(subject.publishedTestCount)}
                                </p>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
