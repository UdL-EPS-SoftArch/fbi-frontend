import type { MyBadge } from "@/types/userBadge";
import { imageUrl } from "./public";

/** What the badges page shows: only the fields it needs (FE-SEC-01). */
export type EarnedBadgeView = {
    key: string;
    name: string;
    description: string;
    iconUrl: string | null;
    earnedAt: string | null;
    /** False when an administrator deactivated the badge after it was earned. */
    stillAwarded: boolean;
};

export function toEarnedBadgeView(badge: MyBadge): EarnedBadgeView {
    return {
        key: badge.link("self").href,
        name: badge.name,
        description: badge.description ?? "",
        iconUrl: imageUrl(badge.iconUrl),
        earnedAt: badge.earnedAt ?? null,
        stillAwarded: badge.badgeActive !== false,
    };
}
