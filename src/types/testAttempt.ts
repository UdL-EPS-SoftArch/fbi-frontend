import { Resource } from "halfred";

/** Context 2.4.3 (values as serialized by the backend enums). */
export type TestAttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "ABANDONED";
export type AttemptType = "REGULAR" | "VALIDATION";

/** Everything except `status` is computed by the server and read-only. */
export interface TestAttemptEntity {
    uri?: string;
    status: TestAttemptStatus;
    attemptType: AttemptType;
    score?: number;
    maxScore?: number;
    attemptNumber?: number;
    durationSeconds?: number;
    correctCount?: number;
    incorrectCount?: number;
    unansweredCount?: number;
    countsForLeaderboard?: boolean;
    questionIds?: number[];
    startedAt?: string;
    submittedAt?: string;
    /** The test was withdrawn: the attempt can still be submitted, but its result does not count. */
    withdrawn?: boolean;
    /** A custom test or a later attempt of an official test: it never changes the leaderboard. */
    practice?: boolean;
}

/** The user is taken from the authenticated session. */
export type TestAttemptInput = Partial<Pick<TestAttemptEntity, "attemptType">> & {
    test: string;
};

export type TestAttempt = TestAttemptEntity & Resource;

/** One row of `/testAttempts/search/myProgress` (US-EST-35): submitted attempts only. */
export interface TestProgress {
    testId: number;
    title: string;
    testType: string;
    attemptCount: number;
    bestScore: number | null;
    leaderboardScore: number | null;
    competitive: boolean;
}

/** A row of `/testAttempts/search/myHistory?projection=testHistory` (US-EST-24): the user's submitted attempts. */
export interface TestHistoryEntity {
    submittedAt?: string;
    subjectName?: string;
    testTitle?: string;
    /** A custom test or an official retake (US-EST-49). */
    practice: boolean;
    score?: number;
    correctCount?: number;
    incorrectCount?: number;
    /** The test is withdrawn now: the attempt doesn't count. */
    withdrawn: boolean;
    countsForLeaderboard: boolean;
}

export type TestHistory = TestHistoryEntity & Resource;
