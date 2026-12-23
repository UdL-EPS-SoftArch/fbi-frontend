import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { UserBadgeService } from "@/api/userBadgeApi";
import { StatusPage } from "@/app/components/statusPage";
import { Button } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { cn } from "@/lib/utils";
import { loadOnServer } from "@/lib/loadOnServer";
import {
    badgesEarnedBy,
    comparePersonalBest,
    toAttemptResultView,
    type AttemptResultView,
    type PersonalBestComparison,
    type ResultStanding,
} from "@/lib/mappers/results";
import { idOf } from "@/lib/mappers/takeTest";
import { isAdmin } from "@/lib/roles";
import type { User } from "@/types/user";

type Loaded =
    | { kind: "result"; view: AttemptResultView }
    | { kind: "in-progress"; takeHref: string | null }
    | { kind: "abandoned"; testHref: string | null };

const STANDING: Record<Exclude<ResultStanding, null>, string> = {
    counts: "Counts for the leaderboard",
    practice: "Practice – doesn't count for rankings",
    "practice-retake": "Practice retake – doesn't change your leaderboard score",
    validation: "Validation – not competitive",
    withdrawn: "Test withdrawn – not counting",
};

/** Only some standings need more than their label. */
const STANDING_DETAIL: Partial<Record<Exclude<ResultStanding, null>, string>> = {
    withdrawn: "Your result is kept, but it won't count for any leaderboard unless the test is published again.",
};

/** `null` when the resource is no longer visible to the user (for example, a withdrawn test). */
async function loadVisible<T>(load: () => Promise<T>): Promise<T | null> {
    try {
        return await load();
    } catch (error) {
        if (error instanceof ApiError && (error.status === 404 || error.status === 403)) return null;
        throw error;
    }
}

async function loadResult(id: string, user: User): Promise<Loaded> {
    const attempts = new TestAttemptService(serverAuthProvider);
    // Another user's attempt answers 403, which shows "Not authorized".
    const attempt = await attempts.getTestAttemptById(id);
    const test = await loadVisible(() => attempts.getTestAttemptTest(attempt));

    if (attempt.status === "IN_PROGRESS") {
        return { kind: "in-progress", takeHref: test ? `/tests/${idOf(test.uri)}/take` : null };
    }
    // Abandoned (Context 2.4.3): never graded, and it can't be continued (FE-EST-45).
    if (attempt.status !== "SUBMITTED") return { kind: "abandoned", testHref: test ? `/tests/${idOf(test.uri)}` : null };

    const [subject, owner] = await Promise.all([
        test ? loadVisible(() => new TestService(serverAuthProvider).getTestSubject(test)) : null,
        attempts.getTestAttemptUser(attempt),
    ]);
    // Badges and the personal best are the current user's: only shown on their own attempt.
    const own = owner.uri === user.uri;
    const [badges, earlier] = await Promise.all([
        own ? new UserBadgeService(serverAuthProvider).getMyBadges({ size: 100 }).then(page => badgesEarnedBy(attempt, page.items)) : [],
        // Administrators' attempts are validation runs, never retakes.
        own && test?.uri && !isAdmin(user) ? attempts.getMySubmittedAttemptsOnTest(test.uri) : [],
    ]);
    const personalBest = comparePersonalBest(attempt, earlier);
    return { kind: "result", view: toAttemptResultView(attempt, test, subject?.uri ?? null, badges, personalBest) };
}

/** Results summary of a submitted attempt (FE-EST-03), as stored by the server. */
export default async function AttemptResultsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // The id goes into a backend URL.
    if (!/^\d+$/.test(id)) notFound();

    const path = `/attempts/${id}`;
    const user = await requireUser(path);
    const result = await loadOnServer(path, () => loadResult(id, user));
    if (!result.ok) return result.fallback;

    const data = result.data;
    if (data.kind === "in-progress") {
        // Not graded yet: carry on answering it.
        if (data.takeHref) redirect(data.takeHref);
        return <StatusPage title="Not submitted yet" message="This attempt has not been submitted."/>;
    }
    if (data.kind === "abandoned") {
        return (
            <StatusPage
                title="Abandoned – not graded"
                message="This attempt was not submitted, so it has no score. It can't be continued."
            >
                {data.testHref && (
                    <Link href={data.testHref} className="text-cyan-arcade underline underline-offset-4">
                        Back to the test
                    </Link>
                )}
            </StatusPage>
        );
    }
    return <Results view={data.view}/>;
}

function Results({ view }: { view: AttemptResultView }) {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-8">
            <header className="flex flex-col gap-3">
                {view.testTypeLabel && (
                    <p className="w-fit bg-edge px-2 py-1 font-pixel text-[0.625rem] uppercase tracking-[1px] text-yellow-arcade">
                        {view.testTypeLabel}
                    </p>
                )}
                <h1 className="[overflow-wrap:anywhere]">Results</h1>
                <p className="text-2xl [overflow-wrap:anywhere]">{view.testTitle}</p>
            </header>

            <section aria-label="Score" className="px-dim flex flex-col gap-6 bg-surface-1 p-5">
                <div className="flex flex-col gap-1">
                    <p className="font-pixel text-xs uppercase tracking-[1px] text-text-2">Score</p>
                    <p className="font-pixel text-4xl tabular-nums text-yellow-arcade">{view.score} / {view.maxScore}</p>
                </div>
                <dl className="grid grid-cols-3 gap-3">
                    <Count label="Correct" value={view.correct} className="text-green-arcade"/>
                    <Count label="Incorrect" value={view.incorrect} className="text-danger-text"/>
                    <Count label="Unanswered" value={view.unanswered} className="text-text-2"/>
                </dl>
                {view.personalBest && (
                    <p className={cn("text-xl", view.personalBest.kind === "improved" && "text-green-arcade")}>
                        {personalBestText(view.personalBest, view.maxScore)}
                    </p>
                )}
                {view.standing && (
                    <div className="flex flex-col gap-1">
                        <p className="text-xl">{STANDING[view.standing]}</p>
                        {STANDING_DETAIL[view.standing] && (
                            <p className="text-base text-text-2">{STANDING_DETAIL[view.standing]}</p>
                        )}
                    </div>
                )}
            </section>

            {view.badges.length > 0 && (
                <section aria-label="Badges earned" className="flex flex-col gap-2">
                    {view.badges.map(name => (
                        <p key={name} className="border-4 border-yellow-arcade bg-card p-3 text-xl">
                            You earned a badge: {name}
                        </p>
                    ))}
                </section>
            )}

            <nav aria-label="Next steps" className="flex flex-wrap gap-3">
                <Button asChild variant="primary">
                    <Link href={view.reviewHref}>Review answers</Link>
                </Button>
                {view.retakeHref && (
                    <Button asChild variant="highlight">
                        <Link href={view.retakeHref}>Retake</Link>
                    </Button>
                )}
                {view.leaderboardHref && (
                    <Button asChild variant="info">
                        <Link href={view.leaderboardHref}>Subject leaderboard</Link>
                    </Button>
                )}
            </nav>
        </main>
    );
}

function personalBestText({ kind, previousBest }: PersonalBestComparison, maxScore: number): string {
    const best = `${previousBest} / ${maxScore}`;
    if (kind === "improved") return `New personal best! Your previous best was ${best}.`;
    if (kind === "same") return `Same as your best (${best}).`;
    return `Below your best (${best}).`;
}

function Count({ label, value, className }: { label: string; value: number; className: string }) {
    return (
        <div className="flex flex-col gap-1 bg-card p-3">
            <dt className="text-base text-text-2">{label}</dt>
            <dd className={`font-pixel text-2xl tabular-nums ${className}`}>{value}</dd>
        </div>
    );
}
