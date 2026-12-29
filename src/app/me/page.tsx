import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LeaderboardService } from "@/api/leaderboardApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { UserBadgeService } from "@/api/userBadgeApi";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { isAdmin } from "@/lib/roles";
import type { User } from "@/types/user";

export const metadata: Metadata = { title: "My profile" };

const PATH = "/me";
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

type Activity = {
    completedTests: number;
    badges: number;
    positions: { label: string; global: boolean; rank: number }[];
};

/** Students only: administrators have no positions or badges. */
async function loadActivity(user: User): Promise<Activity> {
    const [completedTests, badges, positions] = await Promise.all([
        new TestAttemptService(serverAuthProvider).countMySubmitted(),
        new UserBadgeService(serverAuthProvider).countMyBadges(),
        new LeaderboardService(serverAuthProvider).getPositionsOfUser(user),
    ]);
    return { completedTests, badges, positions };
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <dt className="font-pixel text-[0.625rem] uppercase tracking-[1px] text-text-2">{label}</dt>
            <dd className="[overflow-wrap:anywhere]">{children}</dd>
        </div>
    );
}

/** FE-EST-29: the logged-in user's own account details and, for students, an activity summary. */
export default async function MyProfilePage() {
    const user = await requireUser(PATH);
    const student = !isAdmin(user);
    const result = await loadOnServer(PATH, () => student ? loadActivity(user) : Promise.resolve(null));
    if (!result.ok) return result.fallback;
    const activity = result.data;
    const globalPosition = activity?.positions.find(position => position.global);
    const subjectPositions = activity?.positions.filter(position => !position.global) ?? [];

    return (
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
            <h1>My profile</h1>

            <section aria-labelledby="account" className="px-dim flex flex-col gap-4 bg-surface-1 p-5">
                <h2 id="account">Account</h2>
                <dl className="grid gap-5 sm:grid-cols-2">
                    <Stat label="Username">{user.username}</Stat>
                    <Stat label="Email">{user.email ?? "–"}</Stat>
                    <Stat label="Registered">
                        {user.createdAt
                            ? <time dateTime={user.createdAt}>{dateFormat.format(new Date(user.createdAt))}</time>
                            : "–"}
                    </Stat>
                </dl>
            </section>

            {activity && (
                <section aria-labelledby="activity" className="px-dim flex flex-col gap-4 bg-surface-1 p-5">
                    <h2 id="activity">Activity</h2>
                    <dl className="grid gap-5 sm:grid-cols-2">
                        <Stat label="Completed tests"><span className="tabular-nums">{activity.completedTests}</span></Stat>
                        <Stat label="Badges"><span className="tabular-nums">{activity.badges}</span></Stat>
                        <Stat label="Global position">
                            {globalPosition ? <span className="tabular-nums">#{globalPosition.rank}</span> : "Not ranked yet"}
                        </Stat>
                        <Stat label="Subject positions">
                            {subjectPositions.length === 0 ? "Not ranked yet" : (
                                <ul className="flex flex-col gap-1">
                                    {subjectPositions.map(position => (
                                        <li key={position.label}>
                                            {position.label}: <span className="tabular-nums">#{position.rank}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Stat>
                    </dl>
                </section>
            )}

            <nav aria-label="My account" className="flex flex-wrap gap-3">
                <Link href="/me/edit" className={buttonVariants({ variant: "primary" })}>Edit profile</Link>
                <Link href="/me/security" className={buttonVariants({ variant: "secondary" })}>Security</Link>
                {student && <Link href="/me/badges" className={buttonVariants({ variant: "secondary" })}>My badges</Link>}
                <Link href="/me/history" className={buttonVariants({ variant: "secondary" })}>History</Link>
            </nav>
        </main>
    );
}
