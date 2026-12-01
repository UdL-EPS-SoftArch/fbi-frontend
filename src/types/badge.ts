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
