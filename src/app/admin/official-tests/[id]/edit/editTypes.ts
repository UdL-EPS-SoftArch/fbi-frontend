import type { QuestionRow } from "@/types/question";
import type { OfficialTestDetails } from "../../testDetails";

export type TestDetails = OfficialTestDetails;

export type QuestionValues = {
    score: number;
    answerId: string;
};

export type EditorQuestion = QuestionRow & Pick<QuestionValues, "answerId"> & {
    options: { id: string; text: string }[];
};

export type OfficialTestEdit =
    | { kind: "details"; previous: TestDetails; next: TestDetails }
    | { kind: "score"; questionId: string; previous: number; next: number }
    | { kind: "answer"; questionId: string; previous: string; next: string };
