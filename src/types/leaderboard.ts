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

/**
 * `/leaderboardSummary` (US-COM-02): the top 5 of the global leaderboard. Students who chose to be
 * anonymous come as "Anonymous student" and administrators never appear.
 */
export interface LeaderboardSummaryEntity {
    username: string | null;
    rank: number;
    score: number;
}

export type LeaderboardSummary = LeaderboardSummaryEntity & Resource;
