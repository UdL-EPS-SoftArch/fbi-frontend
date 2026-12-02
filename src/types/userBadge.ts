import { Resource } from "halfred";

/** Awarded by the server; only `isVisible` is meant to be changed by its owner. */
export interface UserBadgeEntity {
    uri?: string;
    earnedAt?: string;
    isVisible: boolean;
}

export type UserBadge = UserBadgeEntity & Resource;
