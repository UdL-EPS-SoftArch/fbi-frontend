import { Resource } from "halfred";

/** `isCorrect` is write-only on the backend: it is never returned (Context 2.4.3). */
export interface AnswerOptionEntity {
    uri?: string;
    optionText: string;
    orderIndex?: number;
}

export type AnswerOptionInput = AnswerOptionEntity & {
    isCorrect: boolean;
    question: string;
};

export type AnswerOption = AnswerOptionEntity & Resource;
