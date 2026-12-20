import { describeRequirement, isKnownRequirement } from "@/lib/badgeRequirements";
import type { Badge, BadgeProgress } from "@/types/badge";
import type { MyBadge } from "@/types/userBadge";
import { imageUrl } from "./public";

/** What the badges page shows: only the fields it needs (FE-SEC-01). */
export type EarnedBadgeView = {
    key: string;
    /** The id of the earned badge (not of the badge itself), to change its visibility. */
    userBadgeId: string;
    /** Whether it appears on the public profile: new badges are visible (FE-EST-41). */
    visible: boolean;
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
        // The self link may be absolute and templated (`{?projection}`).
        userBadgeId: badge.link("self").href.match(/\/userBadges\/(\d+)/)?.[1] ?? "",
        visible: badge.isVisible !== false,
        name: badge.name,
        description: badge.description ?? "",
        iconUrl: imageUrl(badge.iconUrl),
        earnedAt: badge.earnedAt ?? null,
        stillAwarded: badge.badgeActive !== false,
    };
}

/** One badge of the "All badges" tab: what it requires and, for students, how close they are. */
export type BadgeRequirementView = {
    key: string;
    name: string;
    iconUrl: string | null;
    requirement: string;
    earned: boolean;
    /** Only when the server measured it for a badge not earned yet. */
    progress: { current: number; target: number } | null;
};

export function toBadgeRequirementView(badge: Badge | BadgeProgress): BadgeRequirementView {
    const earned = "earned" in badge && badge.earned === true;
    const target = badge.requirementValue;
    const current = "progress" in badge ? badge.progress : undefined;
    return {
        key: badge.link("self").href,
        name: badge.name,
        iconUrl: imageUrl(badge.iconUrl),
        requirement: describeRequirement(badge.requirementType, target),
        earned,
        progress: !earned && typeof current === "number" && typeof target === "number"
            && isKnownRequirement(badge.requirementType)
            ? { current: Math.min(current, target), target }
            : null,
    };
}
