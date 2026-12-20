/*
 * Human-readable badge requirements (FE-EST-28). The backend measures these types
 * (BadgeService.RequirementType); any other value is shown as a neutral text, never as a code.
 */

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

const REQUIREMENTS: Record<string, (value: number) => string> = {
    OFFICIAL_TESTS_COMPLETED: value => `Complete ${value} ${plural(value, "official test", "official tests")}`,
    PERFECT_SCORES: value => `Get a perfect score in ${value} ${plural(value, "official test", "official tests")}`,
    OFFICIAL_SCORE_TOTAL: value => `Score ${value} ${plural(value, "point", "points")} in official tests`,
};

export const UNKNOWN_REQUIREMENT = "Special requirement";

/** Whether the server measures this requirement, so progress can be shown for it. */
export function isKnownRequirement(type: string | null | undefined): boolean {
    return !!type && type in REQUIREMENTS;
}

export function describeRequirement(type: string | null | undefined, value: number | null | undefined): string {
    const describe = type ? REQUIREMENTS[type] : undefined;
    return describe && typeof value === "number" ? describe(value) : UNKNOWN_REQUIREMENT;
}
