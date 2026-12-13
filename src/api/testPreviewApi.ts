import type { AuthProvider } from "@/lib/authProvider";
import type { Test } from "@/types/test";
import { ApiError } from "./apiError";
import { getHal, mergeHal, postHal } from "./halClient";

type PublicationRequirement = {
    passed: boolean;
    target: { type: "TEST" | "QUESTION"; uri: string | null };
};

export type PreviewAnswer = { questionId: number; selectedOptionId: number };

export class TestPreviewService {
    constructor(private readonly authProvider: AuthProvider) {}

    async getIncompleteQuestionUris(test: Test): Promise<string[]> {
        const { requirements } = mergeHal<{ requirements: PublicationRequirement[] }>(
            await getHal(test.link("publicationCheck").href, this.authProvider),
        );
        return requirements.flatMap(({ passed, target }) =>
            !passed && target.type === "QUESTION" && target.uri ? [target.uri] : []);
    }

    async grade(test: string, answers: PreviewAnswer[]): Promise<number> {
        const { score } = mergeHal<{ score: number }>(
            await postHal("/test-previews", { test, answers }, this.authProvider),
        );
        if (!Number.isInteger(score)) throw new ApiError({ status: 502 });
        return score;
    }
}
