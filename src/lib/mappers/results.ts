import type { Test } from "@/types/test";
import type { TestAttempt } from "@/types/testAttempt";
import type { MyBadge } from "@/types/userBadge";
import { idOf } from "./takeTest";

/** How the attempt relates to the leaderboard, as decided by the server. */
export type ResultStanding = "counts" | "practice" | "practice-retake" | "validation" | "withdrawn" | null;

/** Plain values for the results page (FE-EST-03); nothing else of the HAL resources reaches the page. */
export type AttemptResultView = {
    testTitle: string;
    testTypeLabel: string | null;
    score: number;
    maxScore: number;
    correct: number;
    incorrect: number;
    unanswered: number;
    standing: ResultStanding;
    /** Badges earned by this submission. */
    badges: string[];
    /** For a retake: how it compares with the best score of the earlier submissions (FE-EST-49). */
    personalBest: PersonalBestComparison | null;
    /** Links; `null` when the page cannot offer them (e.g. the test is no longer visible). */
    leaderboardHref: string | null;
    reviewHref: string;
    retakeHref: string | null;
};

export type PersonalBestComparison = { kind: "improved" | "same" | "below"; previousBest: number };

/**
 * Compares a submitted attempt with the same user's earlier submitted attempts of the test.
 * `earlier` may contain any attempts of the user on that test: only submitted regular ones before
 * `attempt` are used. `null` when there is none (the attempt is not a retake).
 */
export function comparePersonalBest(attempt: TestAttempt, earlier: TestAttempt[]): PersonalBestComparison | null {
    const submittedAt = attempt.submittedAt ? Date.parse(attempt.submittedAt) : NaN;
    if (Number.isNaN(submittedAt) || attempt.attemptType !== "REGULAR") return null;
    const scores = earlier
        .filter(other => other.uri !== attempt.uri && other.status === "SUBMITTED" && other.attemptType === "REGULAR")
        .filter(other => other.submittedAt !== undefined && Date.parse(other.submittedAt) < submittedAt)
        .map(other => other.score ?? 0);
    if (scores.length === 0) return null;
    const previousBest = Math.max(...scores);
    const score = attempt.score ?? 0;
    const kind = score > previousBest ? "improved" : score === previousBest ? "same" : "below";
    return { kind, previousBest };
}

/**
 * The backend does not say which submission awarded a badge, only when (`earnedAt`). Badges are
 * awarded while the submission is saved, so a badge earned within this window after `submittedAt`
 * is taken as earned by it.
 */
const AWARD_WINDOW_MS = 60_000;

export function badgesEarnedBy(attempt: TestAttempt, badges: MyBadge[]): string[] {
    const submitted = attempt.submittedAt ? Date.parse(attempt.submittedAt) : NaN;
    if (Number.isNaN(submitted)) return [];
    return badges
        .filter(badge => {
            const earned = badge.earnedAt ? Date.parse(badge.earnedAt) : NaN;
            return earned >= submitted && earned - submitted <= AWARD_WINDOW_MS;
        })
        .map(badge => badge.name);
}

function standingOf(attempt: TestAttempt, test: Test | null): ResultStanding {
    if (test?.testType === "CUSTOM") return "practice";
    if (attempt.attemptType === "VALIDATION") return "validation";
    if (attempt.withdrawn) return "withdrawn";
    if (attempt.practice) return "practice-retake";
    return attempt.countsForLeaderboard ? "counts" : null;
}

export function toAttemptResultView(
    attempt: TestAttempt,
    test: Test | null,
    subjectUri: string | null,
    badges: string[],
    personalBest: PersonalBestComparison | null = null,
): AttemptResultView {
    const attemptId = idOf(attempt.uri);
    const official = test?.testType === "OFFICIAL";
    const competitive = official && attempt.attemptType === "REGULAR";
    return {
        testTitle: test?.title ?? "Test",
        testTypeLabel: test ? (official ? "Official test" : "Practice (custom test)") : null,
        score: attempt.score ?? 0,
        maxScore: attempt.maxScore ?? 0,
        correct: attempt.correctCount ?? 0,
        incorrect: attempt.incorrectCount ?? 0,
        unanswered: attempt.unansweredCount ?? 0,
        standing: standingOf(attempt, test),
        badges,
        personalBest,
        leaderboardHref: competitive && subjectUri ? `/subjects/${idOf(subjectUri)}/leaderboard` : null,
        reviewHref: `/attempts/${attemptId}/review`,
        retakeHref: test ? `/tests/${idOf(test.uri)}/take` : null,
    };
}
