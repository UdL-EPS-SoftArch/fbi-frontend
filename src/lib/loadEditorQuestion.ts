import type { AnswerOptionService } from "@/api/answerOptionApi";
import type { EditorQuestion } from "@/components/test-editor/answerKey";
import { readEditorOptions } from "@/lib/editorOptions";
import { questionRow, type Question } from "@/types/question";

export async function loadEditorQuestion(question: Question, options: AnswerOptionService): Promise<EditorQuestion> {
    const row = questionRow(question);
    return { ...row, ...await readEditorOptions(row.id, options) };
}
