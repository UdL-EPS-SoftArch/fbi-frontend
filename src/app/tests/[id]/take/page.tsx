import { notFound } from "next/navigation";
import { AnswerAttemptService } from "@/api/answerAttemptApi";
import { ApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { StatusPage } from "@/app/components/statusPage";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { loadTakeTestView } from "@/lib/loadTakeTestView";
import { idOf, type RetakeView, type TakeAttemptView, type TakeTestView } from "@/lib/mappers/takeTest";
import { isAdmin } from "@/lib/roles";
import type { Test } from "@/types/test";
import type { TestAttempt } from "@/types/testAttempt";
import type { User } from "@/types/user";
import { TakeTest } from "./takeTest";

type TakePageView = { test: TakeTestView; attempt: TakeAttemptView | null; retake: RetakeView | null };

/** Whether a new attempt would be a retake. Administrators only run validations, never retakes. */
async function loadRetake(test: Test, testUri: string, user: User): Promise<RetakeView | null> {
    if (isAdmin(user)) return null;
    const progress = await new TestAttemptService(serverAuthProvider).getMyProgressOnTest(testUri);
    if (!progress || progress.attemptCount === 0) return null;
    return {
        official: test.testType === "OFFICIAL",
        leaderboardScore: progress.leaderboardScore,
        maxScore: test.maxScore ?? 0,
    };
}

/** The stored answers of the attempt, by question id (a question has at most one answer). */
async function loadAnswers(attempt: TestAttempt): Promise<TakeAttemptView["answers"]> {
    const service = new AnswerAttemptService(serverAuthProvider);
    const { items } = await service.getAnswerAttemptsByAttempt(attempt, { size: 200 });
    const entries = await Promise.all(items.map(async answer => {
        try {
            const [question, option] = await Promise.all([
                service.getAnswerQuestion(answer),
                service.getAnswerSelectedOption(answer),
            ]);
            return [idOf(question.uri), { answerId: idOf(answer.uri), optionId: idOf(option.uri) }] as const;
        } catch (error) {
            // An answer without a selected option has nothing to restore.
            if (error instanceof ApiError && error.status === 404) return null;
            throw error;
        }
    }));
    return Object.fromEntries(entries.filter(entry => entry !== null));
}

/** Returns only the view models: the HAL resources stay on the server. `null` when it can't be taken. */
async function loadTakeTest(id: string, user: User): Promise<TakePageView | null> {
    let test: Test;
    try {
        test = await new TestService(serverAuthProvider).getTestById(id);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    }
    const attempt = await new TestAttemptService(serverAuthProvider).findMyAttemptInProgress(user, `/tests/${id}`);
    // A new attempt needs a published test; one already in progress can always be finished.
    if (!attempt && test.status !== "PUBLISHED") return null;

    const [view, answers, retake] = await Promise.all([
        loadTakeTestView(test),
        attempt ? loadAnswers(attempt) : null,
        attempt ? null : loadRetake(test, `/tests/${id}`, user),
    ]);
    if (attempt?.questionIds) {
        const byId = new Map(view.questions.map(question => [question.id, question]));
        view.questions = attempt.questionIds.flatMap(id => {
            const question = byId.get(String(id));
            return question ? [question] : [];
        });
    }
    return {
        test: view,
        retake,
        attempt: attempt && answers ? {
            id: idOf(attempt.uri),
            withdrawn: attempt.withdrawn === true || test.status === "WITHDRAWN",
            validation: attempt.attemptType === "VALIDATION",
            answers,
        } : null,
    };
}

/**
 * Starts or continues an attempt and saves each answer as it is chosen (FE-EST-01).
 * Opening the page never creates an attempt (link prefetches would): the "Start" button does.
 * Submitting belongs to FE-EST-02.
 */
export default async function TakeTestPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // The id goes into a backend URL.
    if (!/^\d+$/.test(id)) notFound();

    const path = `/tests/${id}/take`;
    const user = await requireUser(path);
    const result = await loadOnServer(path, () => loadTakeTest(id, user));
    if (!result.ok) return result.fallback;
    if (!result.data) {
        return <StatusPage title="Test not available" message="This test cannot be taken right now."/>;
    }
    return <TakeTest testId={id} test={result.data.test} attempt={result.data.attempt} retake={result.data.retake}/>;
}
