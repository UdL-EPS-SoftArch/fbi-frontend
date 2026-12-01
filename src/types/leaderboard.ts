import { Resource } from "halfred";

/** Context 2.4.2 / 2.4.10: only two types exist in the initial release. */
export type LeaderboardType = "SUBJECT" | "GLOBAL";

/**
 * Derived data, never written by clients. The `user` link is not exported by
 * the backend; global entries have no `subject` link.
 */
export interface LeaderboardEntity {
    uri?: string;
    leaderboardType: LeaderboardType;
    score?: number;
    rank?: number;
    calculatedAt?: string;
}

export type Leaderboard = LeaderboardEntity & Resource;
