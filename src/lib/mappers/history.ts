import type { TestHistory } from "@/types/testAttempt";

/** Plain values of one row of my history (FE-EST-24); nothing else of the HAL resource reaches the page. */
export type HistoryRowView = {
    key: string;
    resultsHref: string;
    submittedAt: string | null;
    subjectName: string;
    testTitle: string;
    type: "Official" | "Practice";
    score: number;
    /** `null` when the backend didn't return it. */
    maxScore: number | null;
    correct: number;
    incorrect: number;
    withdrawn: boolean;
};

export function toHistoryRowView(row: TestHistory & { maxScore?: number }): HistoryRowView {
    const id = row.link("self").href.replace(/\{[^}]*}$/, "").match(/\/testAttempts\/(\d+)$/)?.[1] ?? "";
    return {
        key: id,
        resultsHref: `/attempts/${id}`,
        submittedAt: row.submittedAt ?? null,
        subjectName: row.subjectName ?? "",
        testTitle: row.testTitle ?? "Test",
        type: row.practice ? "Practice" : "Official",
        score: row.score ?? 0,
        maxScore: row.maxScore ?? null,
        correct: row.correctCount ?? 0,
        incorrect: row.incorrectCount ?? 0,
        withdrawn: row.withdrawn,
    };
}
