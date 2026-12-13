import type { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError } from "@/api/apiError";
import { readPages } from "@/api/halService";
import type { EditorQuestion } from "@/components/test-editor/answerKey";
import { questionRow, type Question } from "@/types/question";

export async function loadEditorQuestion(question: Question, options: AnswerOptionService): Promise<EditorQuestion> {
    const row = questionRow(question);
    const answers: EditorQuestion["options"] = [];
    let answerId = "";
    for await (const items of readPages(page => options.getAnswerKey(`/questions/${row.id}`, { page, size: 50 }))) {
        for (const option of items) {
            if (typeof option.isCorrect !== "boolean") throw new ApiError({ status: 502 });
            const id = option.link("self").href.split("/").at(-1)!;
            answers.push({ id, text: option.optionText });
            if (option.isCorrect) answerId = id;
        }
    }
    return { ...row, answerId, options: answers };
}
