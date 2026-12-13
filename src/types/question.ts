import { Resource } from "halfred";

export type QuestionType = "SINGLE_CHOICE";

export interface QuestionEntity {
    uri?: string;
    questionText: string;
    questionType: QuestionType;
    /** Non-negative integer (Context 2.4.3). */
    score: number;
    /** Read-only. */
    orderIndex?: number;
    /** Read-only. */
    scored?: boolean;
    annulled?: boolean | null;
    createdAt?: string;
    updatedAt?: string;
}

export type QuestionInput = Pick<QuestionEntity, "questionText"> &
    Partial<Pick<QuestionEntity, "questionType" | "score">> & {
    test: string;
};

export type Question = QuestionEntity & Resource;

export type QuestionRow = {
    id: string;
    text: string;
    score: number;
    annulled?: boolean;
};

export function questionRow(question: Question): QuestionRow {
    return {
        id: question.link("self").href.split("/").at(-1)!,
        text: question.questionText,
        score: question.score,
        annulled: question.annulled === true,
    };
}
