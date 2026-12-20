import type { AuthProvider } from "@/lib/authProvider";
import type { AnswerOption, AnswerOptionInput } from "@/types/answerOption";
import type { PageParams, PageResult } from "@/types/page";
import type { Question } from "@/types/question";
import { HalService } from "./halService";

export class AnswerOptionService extends HalService<AnswerOption> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "answerOptions");
    }

    getAnswerOptions(params?: PageParams): Promise<PageResult<AnswerOption>> { return this.list(params); }
    getAnswerOptionById(id: string): Promise<AnswerOption> { return this.getById(id); }
    createAnswerOption(option: AnswerOptionInput): Promise<AnswerOption> { return this.create(option); }
    updateAnswerOption(option: AnswerOption | string, changes: Partial<AnswerOptionInput>, etag?: string): Promise<AnswerOption> {
        return this.update(option, changes, etag);
    }
    replaceAnswerOption(option: AnswerOption | string, payload: AnswerOptionInput): Promise<AnswerOption> {
        return this.replace(option, payload);
    }
    deleteAnswerOption(option: AnswerOption | string, etag?: string): Promise<void> { return this.remove(option, etag); }

    // Backend searches (a question has no `options` link)
    getAnswerOptionsByQuestion(question: Question, params?: PageParams): Promise<PageResult<AnswerOption>> {
        return this.search("findByQuestion", { question: question.uri ?? "" }, params);
    }

    getAnswerKey(questionUri: string, params?: PageParams): Promise<PageResult<AnswerOption & { isCorrect?: boolean }>> {
        return this.search("findByQuestion", { question: questionUri, projection: "answerKey" }, params);
    }

    // HAL links
    getAnswerOptionQuestion(option: AnswerOption): Promise<Question> {
        return this.followOne<Question>(option, "question");
    }
}
