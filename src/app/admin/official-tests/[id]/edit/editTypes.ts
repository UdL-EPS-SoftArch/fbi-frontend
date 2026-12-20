export type { EditorQuestion } from "@/components/test-editor/answerKey";
import type { OfficialTestDetails } from "../../testDetails";

export type TestDetails = OfficialTestDetails;

export type QuestionValues = {
    score: number;
};

export type OfficialTestEdit =
    | { kind: "order"; questionIds: string[] }
    | { kind: "details"; previous: TestDetails; next: TestDetails }
    | { kind: "score"; questionId: string; previous: number; next: number }
    | { kind: "options"; questionId: string; answerId: string };
