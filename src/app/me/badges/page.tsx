import type { Metadata } from "next";
import Link from "next/link";
import { readPages } from "@/api/halService";
import { UserBadgeService } from "@/api/userBadgeApi";
import { EmptyState } from "@/components/common/emptyState";
import { Button } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { type EarnedBadgeView, toEarnedBadgeView } from "@/lib/mappers/badges";

export const metadata: Metadata = { title: "My badges" };

const PATH = "/me/badges";
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

/** Every badge the user has earned, newest first, including badges deactivated since. */
async function loadBadges(): Promise<EarnedBadgeView[]> {
    const service = new UserBadgeService(serverAuthProvider);
    const badges: EarnedBadgeView[] = [];
    for await (const page of readPages(page => service.getMyBadges({ page, size: 100, sort: ["earnedAt,desc"] }))) {
        badges.push(...page.map(toEarnedBadgeView));
    }
    return badges;
}

/** The badges the student has earned (FE-EST-27). */
export default async function MyBadgesPage() {
    await requireUser(PATH);
    const result = await loadOnServer(PATH, loadBadges);
    if (!result.ok) return result.fallback;
    const badges = result.data;

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-3">
                <h1>My badges</h1>
                <p className="max-w-2xl text-text-2">Badges are awarded when you submit official tests.</p>
            </header>

            {badges.length === 0 ? (
                <EmptyState
                    title="No badges yet"
                    description="Take official tests to earn your first badge."
                    action={<Button asChild><Link href="/tests">Browse tests</Link></Button>}
                />
            ) : (
                <ul aria-label="Earned badges" className="grid gap-4 sm:grid-cols-2">
                    {badges.map(badge => (
                        <li key={badge.key} className="px-dim flex min-w-0 gap-4 bg-surface-1 p-5">
                            {badge.iconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element -- icons come from any host
                                <img src={badge.iconUrl} alt="" className="size-12 shrink-0"/>
                            ) : (
                                <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center bg-yellow-arcade font-pixel text-ink-dark">★</span>
                            )}
                            <div className="flex min-w-0 flex-col gap-1">
                                <h2 className="text-lg [overflow-wrap:anywhere]">{badge.name}</h2>
                                {badge.description && <p className="text-text-2 [overflow-wrap:anywhere]">{badge.description}</p>}
                                {badge.earnedAt && (
                                    <p className="text-sm text-text-2">
                                        Earned on <time dateTime={badge.earnedAt}>{dateFormat.format(new Date(badge.earnedAt))}</time>
                                    </p>
                                )}
                                {!badge.stillAwarded && (
                                    <p className="text-sm text-yellow-arcade">No longer awarded to new players</p>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
