import type { AuthProvider } from "@/lib/authProvider";
import type { AnswerAttempt, AnswerAttemptInput } from "@/types/answerAttempt";
import type { AnswerOption } from "@/types/answerOption";
import type { PageParams, PageResult } from "@/types/page";
import type { Question } from "@/types/question";
import type { TestAttempt } from "@/types/testAttempt";
import { HalService } from "./halService";

/** Answers are graded server-side; the owner can record or change the selected option. */
export class AnswerAttemptService extends HalService<AnswerAttempt> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "answerAttempts");
    }

    getAnswerAttempts(params?: PageParams): Promise<PageResult<AnswerAttempt>> { return this.list(params); }
    getAnswerAttemptById(id: string): Promise<AnswerAttempt> { return this.getById(id); }
    createAnswerAttempt(answer: AnswerAttemptInput): Promise<AnswerAttempt> { return this.create(answer); }
    updateAnswerAttempt(
        answer: AnswerAttempt | string, changes: Pick<AnswerAttemptInput, "selectedOption">,
    ): Promise<AnswerAttempt> {
        return this.update(answer, changes);
    }

    // Backend searches (an attempt has no `answerAttempts` link)
    getAnswerAttemptsByAttempt(attempt: TestAttempt | string, params?: PageParams): Promise<PageResult<AnswerAttempt>> {
        const uri = typeof attempt === "string" ? attempt : attempt.uri ?? "";
        return this.search("findByAttempt", { attempt: uri }, params);
    }

    // HAL links
    getAnswerTestAttempt(answer: AnswerAttempt): Promise<TestAttempt> {
        return this.followOne<TestAttempt>(answer, "attempt");
    }
    getAnswerQuestion(answer: AnswerAttempt): Promise<Question> {
        return this.followOne<Question>(answer, "question");
    }
    getAnswerSelectedOption(answer: AnswerAttempt): Promise<AnswerOption> {
        return this.followOne<AnswerOption>(answer, "selectedOption");
    }
}
