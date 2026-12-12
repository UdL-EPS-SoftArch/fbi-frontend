export type TestDetails = {
    title: string;
    description: string;
};

export type QuestionValues = {
    score: number;
    answerId: string;
};

export type EditorQuestion = QuestionValues & {
    id: string;
    text: string;
    options: { id: string; text: string }[];
};

export type OfficialTestEdit =
    | { kind: "details"; previous: TestDetails; next: TestDetails }
    | { kind: "score"; questionId: string; previous: number; next: number }
    | { kind: "answer"; questionId: string; previous: string; next: string };
