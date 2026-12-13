"use server";

import { unstable_rethrow } from "next/navigation";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError, toApiError } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { TestService } from "@/api/testApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { detailsOf, sameDetails } from "../../testDetails";
import type { OfficialTestEdit } from "./editTypes";

function checkId(id: string) {
    if (!/^\d+$/.test(id)) throw new ApiError({ status: 400 });
}

function requireVersion(matches: boolean, etag: string | null) {
    if (!matches) throw new ApiError({ status: 409 });
    if (!etag) throw new ApiError({ status: 502 });
    return etag;
}

export async function prepareOfficialTestEdits(id: string, edits: OfficialTestEdit[]) {
    await requireAdmin();
    try {
        checkId(id);
        const tests = new TestService(serverAuthProvider);
        const { item: test, etag: testEtag } = await tests.getVersionedItem(id);
        if (test.testType !== "OFFICIAL") throw new ApiError({ status: 404 });

        const storedDetails = async () => {
            const subject = await tests.getTestSubject(test);
            return detailsOf(test, subject.uri ?? subject.link("self").href);
        };
        const questions = new QuestionService(serverAuthProvider);
        const options = new AnswerOptionService(serverAuthProvider);
        const attempts = new TestAttemptService(serverAuthProvider);
        const [attemptCount, etags] = await Promise.all([
            attempts.countSubmittedRegularAttempts(`/tests/${id}`),
            Promise.all(edits.map(async edit => {
                if (edit.kind === "details") {
                    return requireVersion(sameDetails(await storedDetails(), edit.previous), testEtag);
                }

                checkId(edit.questionId);
                if (edit.kind === "score") {
                    const { item, etag } = await questions.getVersionedItem(edit.questionId);
                    return requireVersion(item.score === edit.previous, etag);
                }

                checkId(edit.next);
                const { etag } = await options.getVersionedItem(edit.next);
                const { items } = await options.getAnswerKey(`/questions/${edit.questionId}`, { size: 50 });
                const correct = items.find(option => option.isCorrect);
                return requireVersion(
                    (correct ? edit.previous !== "" && correct.link("self").href.endsWith(`/${edit.previous}`) : !edit.previous)
                        && items.some(option => option.link("self").href.endsWith(`/${edit.next}`)),
                    etag,
                );
            })),
        ]);
        return { ok: true as const, attemptCount, etags };
    } catch (failure) {
        unstable_rethrow(failure);
        const error = toApiError(failure);
        return { ok: false as const, status: error.status, message: error.userMessage };
    }
}
