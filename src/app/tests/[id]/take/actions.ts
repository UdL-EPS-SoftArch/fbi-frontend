"use server";

import { unstable_rethrow } from "next/navigation";
import { AnswerAttemptService } from "@/api/answerAttemptApi";
import { ApiError, toApiError } from "@/api/apiError";
import { TestAttemptService } from "@/api/testAttemptApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";

/*
 * The browser never talks to the backend while a test is taken: these actions do, and they answer
 * with plain values only. The backend's answer resources carry grading fields (empty until the
 * attempt is submitted), and those names must not reach the browser (FE-SEC-01).
 */

export type ActionResult = { ok: true } | { ok: false; message: string };
export type SaveAnswerResult =
    | { ok: true; answerId: string; withdrawn: boolean }
    | { ok: false; message: string; withdrawn: boolean };

export type SaveAnswerInput = {
    attemptId: string;
    questionId: string;
    optionId: string;
    /** Set once the question has a stored answer: it is then changed instead of created. */
    answerId: string | null;
};

const ID = /^\d+$/;
const WITHDRAWN = "The test was withdrawn, so answers can no longer be changed.";

function checkIds(...ids: (string | null)[]) {
    if (ids.some(id => id !== null && !ID.test(id))) throw new ApiError({ status: 400 });
}

function failure(error: unknown) {
    unstable_rethrow(error);
    return { ok: false as const, message: toApiError(error).userMessage };
}

/** Creates the attempt; if one is already in progress the page simply continues it. */
export async function startAttempt(testId: string): Promise<ActionResult> {
    await requireUser(`/tests/${testId}/take`);
    try {
        checkIds(testId);
        await new TestAttemptService(serverAuthProvider).startTestAttempt({ test: `/tests/${testId}` });
        return { ok: true };
    } catch (error) {
        if (error instanceof ApiError && error.status === 409) return { ok: true };
        return failure(error);
    }
}

/** Records the selected option: the first time the answer is created, then it is changed. */
export async function saveAnswer(input: SaveAnswerInput): Promise<SaveAnswerResult> {
    try {
        const { attemptId, questionId, optionId } = input;
        checkIds(attemptId, questionId, optionId, input.answerId);
        // Checked first: once the test is withdrawn the backend hides its options, and changing an
        // answer would silently clear the stored choice instead of failing.
        if (await isWithdrawn(attemptId)) return { ok: false, message: WITHDRAWN, withdrawn: true };
        const answers = new AnswerAttemptService(serverAuthProvider);
        const selectedOption = `/answerOptions/${optionId}`;

        let answerId = input.answerId;
        if (answerId === null) {
            try {
                const created = await answers.createAnswerAttempt({
                    attempt: `/testAttempts/${attemptId}`, question: `/questions/${questionId}`, selectedOption,
                });
                answerId = idOf(created.uri);
            } catch (error) {
                // Saved by an earlier request whose reply was lost: change that answer instead.
                if (!(error instanceof ApiError && error.status === 409)) throw error;
                answerId = await findAnswerId(answers, attemptId, questionId);
                await answers.updateAnswerAttempt(answerId, { selectedOption });
            }
        } else {
            await answers.updateAnswerAttempt(answerId, { selectedOption });
        }

        return { ok: true, answerId, withdrawn: false };
    } catch (error) {
        // Withdrawn between the check and the save: the backend then rejects the answer.
        const withdrawn = ID.test(input.attemptId) && await isWithdrawn(input.attemptId).catch(() => false);
        if (withdrawn) return { ok: false, message: WITHDRAWN, withdrawn };
        return { ...failure(error), withdrawn: false };
    }
}

async function isWithdrawn(attemptId: string): Promise<boolean> {
    const attempt = await new TestAttemptService(serverAuthProvider).getTestAttemptById(attemptId);
    return attempt.withdrawn === true;
}

/** Submits the attempt for grading (FE-EST-02). Submitting it again is accepted by the backend. */
export async function submitAttempt(attemptId: string): Promise<ActionResult> {
    try {
        checkIds(attemptId);
        await new TestAttemptService(serverAuthProvider).submit(attemptId);
        return { ok: true };
    } catch (error) {
        return failure(error);
    }
}

function idOf(uri: string | undefined): string {
    const id = uri?.split("/").pop() ?? "";
    if (!ID.test(id)) throw new ApiError({ status: 502 });
    return id;
}

async function findAnswerId(answers: AnswerAttemptService, attemptId: string, questionId: string): Promise<string> {
    const { items } = await answers.getAnswerAttemptsByAttempt(`/testAttempts/${attemptId}`, { size: 200 });
    for (const answer of items) {
        if ((await answers.getAnswerQuestion(answer)).uri === `/questions/${questionId}`) return idOf(answer.uri);
    }
    throw new ApiError({ status: 409 });
}
