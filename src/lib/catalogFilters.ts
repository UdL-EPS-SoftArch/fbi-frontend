import type { TestDifficulty, TestType } from "@/types/test";

/**
 * The catalog's search and filters (FE-COM-04) as they are kept in the URL, so a reload or a shared
 * link shows the same results: `/tests?q=algebra&subject=3&type=OFFICIAL&difficulty=EASY&tags=a,b&sort=popular`.
 * Values that aren't valid are ignored, never sent to the backend.
 */
export type CatalogFilters = {
    q: string;
    /** The subject's id. */
    subject: string;
    type: TestType | "";
    difficulty: TestDifficulty | "";
    tags: string[];
    sort: "newest" | "popular";
};

export type CatalogSearchParams = Record<string, string | string[] | undefined>;

export const TEST_TYPES: { value: TestType; label: string }[] = [
    { value: "OFFICIAL", label: "Official" },
    { value: "CUSTOM", label: "Custom" },
];

export const DIFFICULTIES: { value: TestDifficulty; label: string }[] = [
    { value: "EASY", label: "Easy" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HARD", label: "Hard" },
];

/** As the backend: at most 5 tags of at most 30 characters, compared in lowercase. */
const MAX_TAGS = 5;
const MAX_TAG_LENGTH = 30;
const MAX_KEYWORD_LENGTH = 100;

function single(value: string | string[] | undefined): string {
    return typeof value === "string" ? value.trim() : "";
}

export function parseTags(value: string): string[] {
    const tags = value.split(",").map(tag => tag.trim().toLowerCase()).filter(tag => tag && tag.length <= MAX_TAG_LENGTH);
    return [...new Set(tags)].slice(0, MAX_TAGS);
}

export function parseCatalogFilters(params: CatalogSearchParams): CatalogFilters {
    const type = single(params.type);
    const difficulty = single(params.difficulty);
    const subject = single(params.subject);
    return {
        q: single(params.q).slice(0, MAX_KEYWORD_LENGTH),
        subject: /^\d{1,18}$/.test(subject) ? subject : "",
        type: TEST_TYPES.find(option => option.value === type)?.value ?? "",
        difficulty: DIFFICULTIES.find(option => option.value === difficulty)?.value ?? "",
        tags: parseTags(single(params.tags)),
        sort: single(params.sort) === "popular" ? "popular" : "newest",
    };
}

/** Whether anything narrows the list (the sort order doesn't). */
export function hasCatalogFilters(filters: CatalogFilters): boolean {
    return Boolean(filters.q || filters.subject || filters.type || filters.difficulty || filters.tags.length);
}

/** `/tests` with only the filters that are set, and the page when it isn't the first. */
export function catalogHref(filters: CatalogFilters, page = 1): string {
    const query = new URLSearchParams();
    if (filters.q) query.set("q", filters.q);
    if (filters.subject) query.set("subject", filters.subject);
    if (filters.type) query.set("type", filters.type);
    if (filters.difficulty) query.set("difficulty", filters.difficulty);
    if (filters.tags.length) query.set("tags", filters.tags.join(","));
    if (filters.sort === "popular") query.set("sort", "popular");
    if (page > 1) query.set("page", String(page));
    const search = query.toString();
    return search ? `/tests?${search}` : "/tests";
}
