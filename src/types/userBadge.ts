import { Resource } from "halfred";

/** Awarded by the server; only `isVisible` is meant to be changed by its owner. */
export interface UserBadgeEntity {
    uri?: string;
    earnedAt?: string;
    isVisible: boolean;
}

export type UserBadge = UserBadgeEntity & Resource;

/** A row of `/userBadges/search/findMine?projection=myBadge`: the badge's details come along. */
export interface MyBadgeEntity extends UserBadgeEntity {
    name: string;
    description?: string;
}

export type MyBadge = MyBadgeEntity & Resource;
