import type { AuthProvider } from "@/lib/authProvider";
import type { Badge, BadgeEntity } from "@/types/badge";
import type { PageParams, PageResult } from "@/types/page";
import { HalService } from "./halService";

/** Admin-managed. Disable (`isActive: false`) rather than delete (Context 2.4.6). */
export class BadgeService extends HalService<Badge> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "badges");
    }

    getBadges(params?: PageParams): Promise<PageResult<Badge>> { return this.list(params); }
    getBadgeById(id: string): Promise<Badge> { return this.getById(id); }
    createBadge(badge: BadgeEntity): Promise<Badge> { return this.create(badge); }
    updateBadge(badge: Badge | string, changes: Partial<BadgeEntity>): Promise<Badge> {
        return this.update(badge, changes);
    }
    replaceBadge(badge: Badge | string, payload: BadgeEntity): Promise<Badge> {
        return this.replace(badge, payload);
    }
    deleteBadge(badge: Badge | string): Promise<void> { return this.remove(badge); }

    // Backend searches
    getBadgesByName(name: string): Promise<PageResult<Badge>> { return this.search("findByName", { name }); }
    getBadgesByActive(isActive: boolean): Promise<PageResult<Badge>> {
        return this.search("findByIsActive", { isActive: String(isActive) });
    }
}
