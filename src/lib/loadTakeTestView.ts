import { AnswerOptionService } from "@/api/answerOptionApi";
import { readPages } from "@/api/halService";
import { QuestionService } from "@/api/questionApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { toTakeTestView, type QuestionWithOptions } from "@/lib/mappers/takeTest";
import type { Test } from "@/types/test";

export async function loadTakeTestView(test: Test) {
    const questions = new QuestionService(serverAuthProvider);
    const options = new AnswerOptionService(serverAuthProvider);
    const entries: QuestionWithOptions[] = [];
    for await (const items of readPages(page => questions.getQuestionsByTest(test, { page, size: 50 }))) {
        entries.push(...await Promise.all(items.map(async question => ({
            question,
            options: (await options.getAnswerOptionsByQuestion(question, { size: 50 })).items,
        }))));
    }
    return toTakeTestView(test, entries);
}
