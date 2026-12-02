import type { AuthProvider } from "@/lib/authProvider";
import type { Leaderboard } from "@/types/leaderboard";
import type { PageParams, PageResult } from "@/types/page";
import type { Subject } from "@/types/subject";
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

    // HAL links
    /** Subject entries only; global entries have no subject link. */
    getLeaderboardSubject(entry: Leaderboard): Promise<Subject> {
        return this.followOne<Subject>(entry, "subject");
    }
}
