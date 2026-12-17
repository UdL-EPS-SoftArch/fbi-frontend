import type { Metadata } from "next";
import { BadgeService } from "@/api/badgeApi";
import { readPages } from "@/api/halService";
import { EmptyState } from "@/components/common/emptyState";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { type BadgeRequirementView, toBadgeRequirementView } from "@/lib/mappers/badges";
import { isAdmin, isStudent } from "@/lib/roles";
import type { User } from "@/types/user";
import { BadgeIcon, BadgesHeader } from "../badgesHeader";

export const metadata: Metadata = { title: "All badges" };

const PATH = "/me/badges/all";

/** Students get their progress; administrators, who never earn badges, see the active badges only. */
async function loadBadges(user: User): Promise<BadgeRequirementView[]> {
    const service = new BadgeService(serverAuthProvider);
    if (isStudent(user) && !isAdmin(user)) {
        return (await service.getMyProgress()).map(toBadgeRequirementView);
    }
    const badges: BadgeRequirementView[] = [];
    for await (const page of readPages(page => service.getBadgesByActive(true, { page, size: 100, sort: ["name,asc"] }))) {
        badges.push(...page.map(toBadgeRequirementView));
    }
    return badges;
}

/** Every badge with what it requires and, for students, how close they are (FE-EST-28). */
export default async function AllBadgesPage() {
    const user = await requireUser(PATH);
    const result = await loadOnServer(PATH, () => loadBadges(user));
    if (!result.ok) return result.fallback;
    const badges = result.data;

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
            <BadgesHeader title="All badges" current="all"/>

            {badges.length === 0 ? (
                <EmptyState title="No badges available" description="New badges will appear here."/>
            ) : (
                <ul aria-label="All badges" className="grid gap-4 sm:grid-cols-2">
                    {badges.map(badge => (
                        <li key={badge.key} className="px-dim flex min-w-0 gap-4 bg-surface-1 p-5">
                            <BadgeIcon url={badge.iconUrl}/>
                            <div className="flex min-w-0 flex-1 flex-col gap-2">
                                <h2 className="text-lg [overflow-wrap:anywhere]">{badge.name}</h2>
                                <p className="text-text-2 [overflow-wrap:anywhere]">{badge.requirement}</p>
                                {badge.earned && (
                                    <p className="w-fit bg-green-arcade px-2 py-1 font-pixel text-[0.625rem] uppercase tracking-[1px] text-ink-dark">
                                        Earned
                                    </p>
                                )}
                                {badge.progress && <Progress {...badge.progress}/>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}

function Progress({ current, target }: { current: number; target: number }) {
    const label = `${current} / ${target}`;
    return (
        <div className="flex flex-col gap-1">
            <p className="font-mono text-sm tabular-nums">Progress: {label}</p>
            <progress value={current} max={target} aria-label={`Progress ${label}`}
                className="h-2 w-full appearance-none [&::-webkit-progress-bar]:bg-edge [&::-webkit-progress-value]:bg-green-arcade [&::-moz-progress-bar]:bg-green-arcade"/>
        </div>
    );
}
