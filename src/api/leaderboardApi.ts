import type { AuthProvider } from "@/lib/authProvider";
import type { Leaderboard, LeaderboardSummary } from "@/types/leaderboard";
import type { PageParams, PageResult } from "@/types/page";
import type { Subject } from "@/types/subject";
import type { User } from "@/types/user";
import { getHal, mergeHalArray } from "./halClient";
import { HalService } from "./halService";

/**
 * Read-only: entries are derived and recalculated by the server (Context 2.4.10).
 * The `user` link is not exported by the backend.
 */
export class LeaderboardService extends HalService<Leaderboard> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "leaderboards");
    }

    getLeaderboards(params?: PageParams): Promise<PageResult<Leaderboard>> { return this.list(params); }
    getLeaderboardById(id: string): Promise<Leaderboard> { return this.getById(id); }

    // Backend searches
    getLeaderboardsBySubject(subject: Subject): Promise<PageResult<Leaderboard>> {
        return this.search("findBySubjectOrderByRankAsc", { subject: subject.uri ?? "" });
    }

    /**
     * Public: a page of a subject's current ranking (FE-COM-06), as last recalculated by the server. The
     * backend answers it with the `leaderboardSummary` projection: only students, and only results that
     * count (no custom tests, no retakes, no withdrawn tests).
     */
    getSubjectLeaderboard(subjectId: string, params?: PageParams): Promise<PageResult<LeaderboardSummary>> {
        return this.search<LeaderboardSummary>("findBySubjectOrderByRankAsc", { subject: `/subjects/${subjectId}` }, params);
    }

    /** Public: the top 5 of the global leaderboard (FE-COM-02). */
    async getGlobalSummary(): Promise<LeaderboardSummary[]> {
        const resource = await getHal("/leaderboardSummary", this.authProvider);
        return mergeHalArray<LeaderboardSummary>(resource.embeddedArray("leaderboards") || []);
    }

    /** The current positions of a user: the global one and one per subject ranked in (FE-EST-29). */
    async getPositionsOfUser(user: User): Promise<{ label: string; global: boolean; rank: number }[]> {
        const entries = await this.search("findByUser", { user: user.uri ?? "" }, { size: 100 });
        const positions = await Promise.all(entries.items.map(async entry => {
            const global = entry.leaderboardType === "GLOBAL";
            const label = global ? "Global" : await this.getLeaderboardSubject(entry).then(subject => subject.name, () => "Subject");
            return { label, global, rank: entry.rank ?? 0 };
        }));
        // Global first, then the subjects by name.
        return positions.sort((a, b) => Number(b.global) - Number(a.global) || a.label.localeCompare(b.label));
    }

    // HAL links
    /** Subject entries only; global entries have no subject link. */
    getLeaderboardSubject(entry: Leaderboard): Promise<Subject> {
        return this.followOne<Subject>(entry, "subject");
    }
}
