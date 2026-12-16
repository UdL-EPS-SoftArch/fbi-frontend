import type { AnswerOption } from "@/types/answerOption";
import type { Question } from "@/types/question";
import type { Test } from "@/types/test";

/*
 * What the browser may know about a test while it is being taken.
 * Every field is copied by name: never spread a HAL resource into these objects, or whatever
 * the backend adds to it (correctness, scores, links) travels to the client with it.
 */

export type TakeOptionView = { id: string; text: string };
export type TakeQuestionView = { id: string; text: string; options: TakeOptionView[] };
export type TakeTestView = {
    title: string;
    typeLabel: "Official test" | "Practice (custom test)";
    questions: TakeQuestionView[];
};

export type QuestionWithOptions = { question: Question; options: AnswerOption[] };

/**
 * Set when the user already submitted the test, so a new attempt is a retake (FE-EST-49). Only an
 * official retake changes nothing in the leaderboard, so only then is `leaderboardScore` shown.
 */
export type RetakeView = {
    official: boolean;
    /** Score of the attempt that counts (the first one); `null` when none counts now. */
    leaderboardScore: number | null;
    maxScore: number;
};

/** The attempt in progress: its id, whether the test was withdrawn, and the stored answers by question id. */
export type TakeAttemptView = {
    id: string;
    withdrawn: boolean;
    /** An administrator's run (FE-ADM-15): as stored by the backend, it never counts. */
    validation: boolean;
    answers: Record<string, { answerId: string; optionId: string }>;
};

/** Numeric id at the end of a HAL URI such as `/questions/12`. */
export function idOf(uri: string | undefined): string {
    return uri?.split("/").pop() ?? "";
}

const byOrder = (a?: number | null, b?: number | null) => (a ?? Number.MAX_SAFE_INTEGER) - (b ?? Number.MAX_SAFE_INTEGER);

function toTakeOptionView(option: AnswerOption): TakeOptionView {
    return { id: idOf(option.uri), text: option.optionText };
}

export function toTakeTestView(test: Test, entries: QuestionWithOptions[]): TakeTestView {
    return {
        title: test.title,
        typeLabel: test.testType === "OFFICIAL" ? "Official test" : "Practice (custom test)",
        questions: [...entries]
            .sort((a, b) => byOrder(a.question.orderIndex, b.question.orderIndex))
            .map(({ question, options }) => ({
                id: idOf(question.uri),
                text: question.questionText,
                options: [...options].sort((a, b) => byOrder(a.orderIndex, b.orderIndex)).map(toTakeOptionView),
            })),
    };
}
