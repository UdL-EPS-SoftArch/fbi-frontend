import Link from "next/link";
import { LeaderboardService } from "@/api/leaderboardApi";
import { TestService } from "@/api/testApi";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/common/emptyState";
import { TestTypeBadge } from "@/components/common/testTypeBadge";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";
import {
    toFeaturedTestView,
    toLeaderboardSummaryView,
    type FeaturedTestView,
    type LeaderboardSummaryView,
} from "@/lib/mappers/public";

type HomeData = {
    loggedIn: boolean;
    featured: FeaturedTestView[];
    topFive: LeaderboardSummaryView[];
};

/** Both blocks are public; the session only decides which call to action is shown. */
async function loadHome(): Promise<HomeData> {
    const [auth, featured, topFive] = await Promise.all([
        serverAuthProvider.getAuth(),
        new TestService(serverAuthProvider).getFeaturedTests(),
        new LeaderboardService(serverAuthProvider).getGlobalSummary(),
    ]);
    return {
        loggedIn: auth !== null,
        featured: featured.map(toFeaturedTestView),
        topFive: topFive.map(toLeaderboardSummaryView),
    };
}

export default async function HomePage() {
    const result = await loadOnServer("/", loadHome);
    if (!result.ok) return result.fallback;
    const { loggedIn, featured, topFive } = result.data;

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-4">
                <h1>Practise for your exams</h1>
                <p className="max-w-2xl text-text-2">
                    Take official and community tests, track your progress and climb the leaderboard.
                </p>
                <div className="flex flex-wrap gap-3">
                    {loggedIn ? (
                        <Link href="/me/history" className={buttonVariants({ variant: "highlight" })}>
                            Continue practising
                        </Link>
                    ) : (
                        <>
                            <Link href="/users/register" className={buttonVariants({ variant: "highlight" })}>
                                Register
                            </Link>
                            <Link href="/login" className={buttonVariants({ variant: "secondary" })}>
                                Log in
                            </Link>
                        </>
                    )}
                </div>
            </header>

            <div className="grid gap-10 lg:grid-cols-3">
                <section aria-labelledby="featured-title" className="flex flex-col gap-4 lg:col-span-2">
                    <h2 id="featured-title">Featured tests</h2>
                    {featured.length === 0 ? (
                        <EmptyState title="No featured tests yet" description="Featured tests will appear here soon."/>
                    ) : (
                        <ul className="grid gap-4 p-1 sm:grid-cols-2">
                            {featured.map(test => (
                                <li key={test.href} className="flex">
                                    <Link
                                        href={test.href}
                                        className="px-dim flex w-full flex-col gap-3 bg-surface-1 p-5 transition-colors hover:bg-edge focus-visible:bg-edge"
                                    >
                                        <h3 className="break-words text-cyan-arcade">{test.title}</h3>
                                        <div className="mt-auto flex flex-wrap items-center gap-3">
                                            <TestTypeBadge type={test.type}/>
                                            {test.subjectName && <span className="text-text-2">{test.subjectName}</span>}
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section aria-labelledby="leaderboard-title" className="flex flex-col gap-4">
                    <h2 id="leaderboard-title">Leaderboard</h2>
                    {topFive.length === 0 ? (
                        <EmptyState title="No rankings yet" description="Submit an official test to enter the leaderboard."/>
                    ) : (
                        <ol aria-label="Top 5 of the global leaderboard" className="px-dim flex flex-col bg-surface-1 p-2">
                            {topFive.map((entry, index) => (
                                <li key={`${entry.position}-${entry.username}-${index}`} className="flex items-center gap-3 px-3 py-2">
                                    <span className="w-10 font-mono tabular-nums text-yellow-arcade">#{entry.position}</span>
                                    <span className="min-w-0 flex-1 truncate">{entry.username}</span>
                                    <span className="font-mono tabular-nums text-text-2">{entry.score} pts</span>
                                </li>
                            ))}
                        </ol>
                    )}
                    <Link href="/leaderboard" className={buttonVariants({ variant: "link" })}>
                        See full leaderboard
                    </Link>
                </section>
            </div>
        </main>
    );
}
