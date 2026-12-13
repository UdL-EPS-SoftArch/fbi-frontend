import type { Test, TestDifficulty, TestInput } from "@/types/test";

/** The details of an official test as the form holds them (US-ADM-08): text fields only. */
export type OfficialTestDetails = {
    title: string;
    description: string;
    /** Subject URI, e.g. `/subjects/1`. */
    subject: string;
    year: string;
    source: string;
    difficulty: "" | TestDifficulty;
    /** Comma-separated. */
    tags: string;
};

export type SubjectChoice = { uri: string; name: string; archived: boolean };

export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;
export const MAX_SOURCE_LENGTH = 200;

export const DIFFICULTIES: { value: TestDifficulty; label: string }[] = [
    { value: "EASY", label: "Easy" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HARD", label: "Hard" },
];

export function splitTags(tags: string): string[] {
    return tags.split(",").map(tag => tag.trim()).filter(Boolean);
}

export function detailsOf(test: Test, subject: string): OfficialTestDetails {
    return {
        title: test.title,
        description: test.description ?? "",
        subject,
        year: test.year == null ? "" : String(test.year),
        source: test.source ?? "",
        difficulty: test.difficulty ?? "",
        tags: (test.tags ?? []).join(", "),
    };
}

/** What the backend receives: empty optional fields are cleared. */
export function detailsPayload(details: OfficialTestDetails): TestInput {
    return {
        title: details.title.trim(),
        description: details.description,
        subject: details.subject,
        year: Number(details.year),
        source: details.source.trim() || null,
        difficulty: details.difficulty || null,
        tags: splitTags(details.tags),
    };
}

/** Compares the values the backend stores (tags are stored lowercase, in any order). */
export function sameDetails(a: OfficialTestDetails, b: OfficialTestDetails): boolean {
    const x = detailsPayload(a);
    const y = detailsPayload(b);
    const tags = (input: TestInput) => (input.tags ?? []).map(tag => tag.toLowerCase()).sort().join(",");
    return x.title === y.title && x.description === y.description && x.subject === y.subject
        && x.year === y.year && x.source === y.source && x.difficulty === y.difficulty && tags(x) === tags(y);
}
