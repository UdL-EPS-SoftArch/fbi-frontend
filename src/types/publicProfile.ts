import type { LeaderboardType } from "./leaderboard";

/**
 * `/users/search/publicProfile?username=` (US-COM-08, Context §2.4.7): a plain JSON record, not a
 * HAL entity. Only students have one. A private profile only carries `username` and `profilePublic`.
 * `fullName` and `email` come only when the student opted in; the frontend never shows them yet (FE-EST-42).
 */
export interface PublicProfile {
    username: string;
    profilePublic: boolean;
    profilePicture?: string | null;
    fullName?: string | null;
    email?: string | null;
    badges?: { name: string; iconUrl?: string | null }[];
    leaderboardPositions?: { leaderboardType: LeaderboardType; rank: number; subjectName?: string | null }[];
    customTests?: { title: string; uri: string }[];
}
