import type { Metadata } from "next";
import Link from "next/link";
import { readPages } from "@/api/halService";
import { SubjectService } from "@/api/subjectApi";
import { EmptyState } from "@/components/common/emptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Subjects" };

type SubjectRow = { id: string; name: string; active: boolean; publishedTestCount: number };

/** Every subject, archived ones included: administrators manage all of them. */
async function loadSubjects(): Promise<SubjectRow[]> {
    const subjects = new SubjectService(serverAuthProvider);
    const rows: SubjectRow[] = [];
    for await (const page of readPages(page => subjects.getSubjects({ page, size: 100, sort: ["name,asc"] }))) {
        for (const subject of page) {
            rows.push({
                id: subject.link("self").href.split("/").at(-1)!,
                name: subject.name,
                active: subject.active !== false,
                publishedTestCount: subject.publishedTestCount ?? 0,
            });
        }
    }
    return rows;
}

function publishedTests(count: number): string {
    return `${count} published test${count === 1 ? "" : "s"}`;
}

/** Subject administration (FE-ADM-04): list, then create or edit. */
export default async function AdminSubjectsPage() {
    await requireAdmin();
    const result = await loadOnServer("/admin/subjects", loadSubjects);
    if (!result.ok) return result.fallback;
    const subjects = result.data;

    return (
        <div className="grid min-w-0 gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1>Subjects</h1>
                <Button asChild><Link href="/admin/subjects/new">New subject</Link></Button>
            </div>

            {subjects.length === 0 ? (
                <EmptyState title="No subjects yet" description="Create the first subject of the curriculum."/>
            ) : (
                <ul aria-label="Subjects" className="grid gap-3">
                    {subjects.map(subject => (
                        <li key={subject.id}
                            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-2 border-edge bg-card px-4 py-3">
                            <h2 className="min-w-0 flex-1 basis-48 text-base [overflow-wrap:anywhere]">{subject.name}</h2>
                            <Badge variant="secondary" className={cn("font-pixel", subject.active
                                ? "bg-cyan-arcade text-background"
                                : "border-edge bg-surface-1 text-text-2")}>
                                {subject.active ? "Active" : "Archived"}
                            </Badge>
                            <span className="text-text-2 tabular-nums">{publishedTests(subject.publishedTestCount)}</span>
                            <Link href={`/admin/subjects/${subject.id}/edit`}
                                  aria-label={`Edit ${subject.name}`}
                                  className="text-cyan-arcade underline underline-offset-4">
                                Edit
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
