import type { TestDifficulty } from "@/types/test";

export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;

export const DIFFICULTIES: { value: TestDifficulty; label: string }[] = [
    { value: "EASY", label: "Easy" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HARD", label: "Hard" },
];

export function splitTags(tags: string): string[] {
    return tags.split(",").map(tag => tag.trim()).filter(Boolean);
}

export function validateTags(value: string): true | string {
    const tags = splitTags(value);
    if (tags.length > MAX_TAGS) return `Use at most ${MAX_TAGS} tags.`;
    if (tags.some(tag => tag.length > MAX_TAG_LENGTH)) {
        return `Each tag can have at most ${MAX_TAG_LENGTH} characters.`;
    }
    return true;
}
