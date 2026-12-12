import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { StatusPage } from "@/app/components/statusPage";
import { AccountRequiredDialog } from "@/components/common/accountRequiredDialog";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { getOptionalUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { toTestDetailView, type TestDetailView } from "@/lib/mappers/public";
import { cn } from "@/lib/utils";
import type { Test, TestDifficulty, TestType } from "@/types/test";
import type { User } from "@/types/user";

export const metadata: Metadata = { title: "Test" };

/** What the logged-in user has done on this test (submitted attempts only for the best score). */
type MyProgressView = { inProgress: boolean; attemptCount: number; bestScore: number | null; maxScore: number };

type TestPageView = { test: TestDetailView; progress: MyProgressView | null };

/** `null` when the test cannot be shown: missing, not published, or private for a visitor. */
async function loadTest(id: string, user: User | null): Promise<TestPageView | null> {
    const tests = new TestService(serverAuthProvider);
    let test: Test;
    try {
        test = await tests.getTestById(id);
    } catch (error) {
        // The backend answers 404 for tests the user may not see (drafts of others, private for visitors).
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    }
    // Drafts and withdrawn tests are never shown here, not even to their author.
    if (test.status !== "PUBLISHED") return null;

    const testUri = `/tests/${id}`;
    const attempts = new TestAttemptService(serverAuthProvider);
    const [detail, progress, inProgress] = await Promise.all([
        tests.getTestDetail(id),
        user ? attempts.getMyProgressOnTest(testUri) : null,
        user ? attempts.hasAttemptInProgress(user, testUri) : false,
    ]);
    return {
        test: toTestDetailView(detail),
        progress: user ? {
            inProgress,
            attemptCount: progress?.attemptCount ?? 0,
            bestScore: progress?.bestScore ?? null,
            maxScore: test.maxScore ?? 0,
        } : null,
    };
}

const TYPE_BADGE: Record<TestType, { label: string; className: string }> = {
    OFFICIAL: { label: "Official", className: "bg-yellow-arcade text-ink-dark" },
    CUSTOM: { label: "Custom", className: "bg-cyan-arcade text-background" },
};

const DIFFICULTY: Record<TestDifficulty, string> = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };

function Detail({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <dt className="font-pixel text-[0.625rem] uppercase tracking-[1px] text-text-2">{label}</dt>
            <dd className="[overflow-wrap:anywhere]">{children}</dd>
        </div>
    );
}

function Actions({ id, progress }: { id: string; progress: MyProgressView | null }) {
    const takePath = `/tests/${id}/take`;
    if (!progress) return <AccountRequiredDialog actionLabel="Take test" returnTo={`/tests/${id}`}/>;
    return (
        <div className="flex flex-col gap-3">
            <Link href={takePath} className={cn(buttonVariants({ variant: "highlight", size: "lg" }), "w-fit")}>
                {progress.inProgress ? "Continue" : "Start"}
            </Link>
            {progress.attemptCount > 0 && (
                <p className="font-mono text-base tabular-nums text-text-2">
                    Attempts: {progress.attemptCount} · Best: {progress.bestScore ?? 0} / {progress.maxScore}
                </p>
            )}
        </div>
    );
}

export default async function TestDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // The id goes into a backend URL.
    if (!/^\d+$/.test(id)) notFound();

    const user = await getOptionalUser();
    const result = await loadOnServer(`/tests/${id}`, () => loadTest(id, user));
    if (!result.ok) return result.fallback;
    if (!result.data) {
        return (
            <StatusPage title="Test not available" message="This test is not published or you cannot see it.">
                <Link href="/" className="text-cyan-arcade underline underline-offset-4">Back to home</Link>
            </StatusPage>
        );
    }
    const { test, progress } = result.data;
    const badge = TYPE_BADGE[test.type];

    return (
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-4">
                <Badge variant="secondary" className={cn("font-pixel", badge.className)}>{badge.label}</Badge>
                <h1>{test.title}</h1>
            </header>

            <section aria-label="Test details" className="px-dim bg-surface-1 p-5">
                <dl className="grid gap-5 sm:grid-cols-2">
                    {test.subjectName && <Detail label="Subject">{test.subjectName}</Detail>}
                    {test.year !== null && <Detail label="Year"><span className="tabular-nums">{test.year}</span></Detail>}
                    <Detail label="Type">{badge.label}</Detail>
                    <Detail label="Questions"><span className="tabular-nums">{test.questionCount}</span></Detail>
                    {test.authorName && <Detail label="Author">{test.authorName}</Detail>}
                    {test.difficulty && <Detail label="Difficulty">{DIFFICULTY[test.difficulty]}</Detail>}
                    {test.tags.length > 0 && <Detail label="Tags">{test.tags.join(", ")}</Detail>}
                </dl>
            </section>

            <Actions id={id} progress={progress}/>
        </main>
    );
}
