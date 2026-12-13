import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { UsersService } from "@/api/userApi";
import { EmptyState } from "@/components/common/emptyState";
import { AvatarSprite } from "@/components/sprites/avatarSprite";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";
import { toPublicProfileView } from "@/lib/mappers/public";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { username } = await params;
    return { title: decodeURIComponent(username) };
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
            <h2 id={id}>{title}</h2>
            {children}
        </section>
    );
}

/** FE-COM-08: only the public fields, mapped on the server; never attempts or results. */
export default async function PublicProfilePage({ params }: Props) {
    const { username: encoded } = await params;
    const username = decodeURIComponent(encoded);
    const path = `/profiles/${encoded}`;
    // A 404 (administrator, suspended, deleted or unknown user) shows ./not-found.tsx.
    const result = await loadOnServer(path, async () =>
        toPublicProfileView(await new UsersService(serverAuthProvider).getPublicProfile(username)));
    if (!result.ok) return result.fallback;
    const profile = result.data;

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 sm:px-6">
            <header className="flex min-w-0 items-center gap-5">
                <Avatar className="size-20 rounded-none border-4 border-edge bg-surface-1">
                    {!profile.isPrivate && profile.avatarUrl && (
                        <AvatarImage src={profile.avatarUrl} alt="" className="object-cover"/>
                    )}
                    <AvatarFallback className="rounded-none bg-surface-1">
                        <AvatarSprite size={48}/>
                    </AvatarFallback>
                </Avatar>
                <h1 className="min-w-0 break-words">{profile.username}</h1>
            </header>

            {profile.isPrivate ? (
                <EmptyState title="This profile is private" description="This student chose not to share their profile."/>
            ) : (
                <div className="grid gap-10 lg:grid-cols-2">
                    <Section id="profile-badges" title="Badges">
                        {profile.badges.length === 0 ? (
                            <p className="text-text-2">No badges to show yet.</p>
                        ) : (
                            <ul className="flex flex-wrap gap-3">
                                {profile.badges.map(badge => (
                                    <li key={badge.name}
                                        className="px-dim flex min-w-0 items-center gap-2 bg-surface-1 px-3 py-2">
                                        {badge.iconUrl && (
                                            // eslint-disable-next-line @next/next/no-img-element -- icons come from any host
                                            <img src={badge.iconUrl} alt="" className="size-6 shrink-0"/>
                                        )}
                                        <span className="break-words">{badge.name}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    <Section id="profile-positions" title="Leaderboard positions">
                        {profile.positions.length === 0 ? (
                            <p className="text-text-2">Not ranked yet.</p>
                        ) : (
                            <ul className="px-dim flex flex-col bg-surface-1 p-2">
                                {profile.positions.map(position => (
                                    <li key={`${position.label}-${position.rank}`} className="flex min-w-0 items-center gap-3 px-3 py-2">
                                        <span className="w-12 shrink-0 font-mono tabular-nums text-yellow-arcade">#{position.rank}</span>
                                        <span className="min-w-0 break-words">{position.label}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    <div className="lg:col-span-2">
                        <Section id="profile-tests" title="Published tests">
                            {profile.customTests.length === 0 ? (
                                <p className="text-text-2">No public tests yet.</p>
                            ) : (
                                <ul className="grid gap-3 sm:grid-cols-2">
                                    {profile.customTests.map(test => (
                                        <li key={test.href} className="flex">
                                            <Link href={test.href}
                                                  className="px-dim w-full break-words bg-surface-1 p-4 text-cyan-arcade transition-colors hover:bg-edge focus-visible:bg-edge">
                                                {test.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Section>
                    </div>
                </div>
            )}
        </main>
    );
}
