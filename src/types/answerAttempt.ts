import { Resource } from "halfred";

/** Graded on the server; `selectedOption` is absent for unanswered questions. */
export interface AnswerAttemptEntity {
    uri?: string;
    isCorrect?: boolean;
    awardedScore?: number;
    answeredAt?: string;
}

export type AnswerAttemptInput = {
    attempt: string;
    question: string;
    /** AnswerOption URI; omit for an unanswered question. */
    selectedOption?: string;
};

export type AnswerAttempt = AnswerAttemptEntity & Resource;
