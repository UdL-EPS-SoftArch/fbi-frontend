import { Resource } from "halfred";

/**
 * Context 2.4.6: supported requirement types are not approved yet, so this
 * stays a plain string until the team fixes the list.
 */
export type BadgeRequirementType = string;

export interface BadgeEntity {
    uri?: string;
    name: string;
    description?: string;
    iconUrl?: string;
    requirementType: BadgeRequirementType;
    requirementValue?: number;
    isActive?: boolean;
    createdAt?: string;
}

export type Badge = BadgeEntity & Resource;

/**
 * A row of `/badges/search/myProgress` (US-EST-28): active badges plus any badge the student has
 * earned. `progress` is only sent for badges not earned yet whose requirement the server can measure.
 */
export interface BadgeProgressEntity {
    name: string;
    iconUrl?: string | null;
    requirementType: BadgeRequirementType;
    requirementValue?: number | null;
    earned: boolean;
    progress?: number;
}

export type BadgeProgress = BadgeProgressEntity & Resource;
