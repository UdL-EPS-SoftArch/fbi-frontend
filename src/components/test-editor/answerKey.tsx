import type { QuestionRow } from "@/types/question";

import type { EditorOptions } from "@/lib/editorOptions";

export type EditorQuestion = QuestionRow & EditorOptions;

export function AnswerKey({ questions }: { questions: EditorQuestion[] }) {
    const maximum = questions.reduce((sum, question) => sum + (question.annulled ? 0 : question.score), 0);

    return (
        <div className="grid min-w-0 gap-4">
            <p className="font-semibold">Maximum score: {maximum}</p>
            {questions.length === 0 && <p>This test has no questions yet.</p>}
            {questions.length > 0 && (
                <ol className="grid min-w-0 gap-3">
                    {questions.map(question => {
                        const correctOption = question.options.find(option => option.id === question.answerId);
                        const missing = !correctOption;
                        return (
                            <li key={question.id}
                                className={`grid min-w-0 gap-1 border-2 bg-card p-4 [overflow-wrap:anywhere] ${missing ? "border-destructive" : "border-edge"}`}>
                                <h2 className="text-base font-semibold">{question.text}</h2>
                                {question.annulled && <p className="font-semibold">Annulled</p>}
                                <p>Score: {question.annulled ? 0 : question.score}</p>
                                {correctOption
                                    ? <p>Correct answer <strong className="block">{correctOption.text}</strong></p>
                                    : <p className="font-semibold text-danger-text">No correct answer</p>}
                            </li>
                        );
                    })}
                </ol>
            )}
        </div>
    );
}
