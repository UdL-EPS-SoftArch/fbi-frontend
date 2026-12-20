import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Question, QuestionInput } from "@/types/question";
import type { Test } from "@/types/test";
import { postHal } from "./halClient";
import { HalService } from "./halService";

export class QuestionService extends HalService<Question> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "questions");
    }

    getQuestions(params?: PageParams): Promise<PageResult<Question>> { return this.list(params); }
    getQuestionById(id: string): Promise<Question> { return this.getById(id); }
    createQuestion(question: QuestionInput): Promise<Question> { return this.create(question); }
    updateQuestion(question: Question | string, changes: Partial<QuestionInput>, etag?: string): Promise<Question> {
        return this.update(question, changes, etag);
    }
    replaceQuestion(question: Question | string, payload: QuestionInput): Promise<Question> {
        return this.replace(question, payload);
    }
    deleteQuestion(question: Question | string): Promise<void> { return this.remove(question); }

    async reorderQuestions(testId: string, questionIds: string[]): Promise<void> {
        await postHal("/question-reorders", { test: `/tests/${testId}`, questionIds: questionIds.map(Number) }, this.authProvider);
    }

    // Backend searches (a test has no `questions` link)
    getQuestionsByTest(test: Test, params?: PageParams): Promise<PageResult<Question>> {
        return this.search("findByTest", { test: test.uri ?? "" }, params);
    }

    // HAL links
    getQuestionTest(question: Question): Promise<Test> { return this.followOne<Test>(question, "test"); }
}
