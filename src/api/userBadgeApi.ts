import type { AuthProvider } from "@/lib/authProvider";
import type { Badge } from "@/types/badge";
import type { PageParams, PageResult } from "@/types/page";
import type { User } from "@/types/user";
import type { MyBadge, UserBadge } from "@/types/userBadge";
import { HalService } from "./halService";

/** Awarded by the server; owners can only toggle `isVisible` (Context 2.4.6). */
export class UserBadgeService extends HalService<UserBadge> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "userBadges");
    }

    getUserBadges(params?: PageParams): Promise<PageResult<UserBadge>> { return this.list(params); }
    getUserBadgeById(id: string): Promise<UserBadge> { return this.getById(id); }
    setUserBadgeVisibility(userBadge: UserBadge | string, isVisible: boolean): Promise<UserBadge> {
        return this.update(userBadge, { isVisible });
    }

    // Backend searches
    getUserBadgesByUser(user: User, params?: PageParams): Promise<PageResult<UserBadge>> {
        return this.search("findByUser", { user: user.uri ?? "" }, params);
    }

    /** The current user's badges with their names (one request). */
    async getMyBadges(params?: PageParams): Promise<PageResult<MyBadge>> {
        return await this.search("findMine", { projection: "myBadge" }, params) as PageResult<MyBadge>;
    }

    /** How many badges the current user has earned (one small request). */
    async countMyBadges(): Promise<number> {
        return (await this.getMyBadges({ page: 0, size: 1 })).page.totalElements;
    }

    // HAL links
    getUserBadgeUser(userBadge: UserBadge): Promise<User> { return this.followOne<User>(userBadge, "user"); }
    getUserBadgeBadge(userBadge: UserBadge): Promise<Badge> { return this.followOne<Badge>(userBadge, "badge"); }
}
