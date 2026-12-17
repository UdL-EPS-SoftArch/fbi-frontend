import type { Leaderboard, LeaderboardSummary } from "@/types/leaderboard";
import type { PublicProfile } from "@/types/publicProfile";
import type { Subject } from "@/types/subject";
import type { CatalogTest, FeaturedTest, Test, TestDetail, TestDifficulty, TestType } from "@/types/test";

/*
 * View models of the public pages. Each one holds only the fields its story lists
 * (docs/Frontend-User-Stories-FBI.md); pages map to these before passing data to a client component.
 */

/**
 * FE-COM-05, test detail: title, subject, year, type, number of questions, difficulty, tags and,
 * for custom tests only, the author's username. Never questions or answers.
 */
export type TestDetailView = {
    title: string;
    subjectName: string | null;
    year: number | null;
    type: TestType;
    questionCount: number;
    difficulty: TestDifficulty | null;
    tags: string[];
    authorName: string | null;
};

export function toTestDetailView(detail: TestDetail): TestDetailView {
    return {
        title: detail.title,
        subjectName: detail.subject?.name ?? null,
        year: detail.year ?? null,
        type: detail.testType,
        questionCount: detail.questionCount,
        difficulty: detail.difficulty ?? null,
        tags: detail.tags ?? [],
        authorName: detail.testType === "CUSTOM" ? detail.authorName ?? null : null,
    };
}

/** FE-COM-01, subjects list: name, short description and number of published tests. */
export type SubjectCardView = {
    href: string;
    name: string;
    description: string;
    publishedTestCount: number;
};

export function toSubjectCardView(subject: Subject): SubjectCardView {
    return {
        href: subject.uri ?? "",
        name: subject.name,
        description: subject.description ?? "",
        publishedTestCount: subject.publishedTestCount ?? 0,
    };
}

/** FE-COM-01, subject page: its public published tests with the Official/Custom badge. */
export type SubjectTestView = { title: string; type: TestType; year: number | null; href?: string };

export function toSubjectTestView(test: Test): SubjectTestView {
    return { title: test.title, type: test.testType, year: test.year ?? null, href: test.uri };
}

/** FE-COM-03, catalog: title, subject, type, number of questions and year. */
export type CatalogTestView = {
    href: string;
    title: string;
    subjectName: string;
    type: TestType;
    questionCount: number;
    year: number | null;
};

/** The catalog row has no `uri` (it is a projection): its self link gives the test's path. */
export function toCatalogTestView(test: CatalogTest): CatalogTestView {
    const self = test.link("self")?.href.replace(/\{[^}]*}$/, "") ?? "";
    const id = self.slice(self.lastIndexOf("/") + 1);
    return {
        href: /^\d+$/.test(id) ? `/tests/${id}` : "",
        title: test.title,
        subjectName: test.subject?.name ?? "",
        type: test.testType,
        questionCount: test.questionCount,
        year: test.year ?? null,
    };
}

/** FE-COM-06 / FE-COM-07, leaderboards: position, username and score. */
export type LeaderboardRowView = { position: number | null; username: string; score: number | null };

/** The username is resolved by the caller: the entry itself does not link to its user. */
export function toLeaderboardRowView(entry: Leaderboard, username: string): LeaderboardRowView {
    return { position: entry.rank ?? null, username, score: entry.score ?? null };
}

/**
 * FE-COM-08, public profile: username, avatar, visible badges, current positions and public custom
 * tests. Full name and email are never part of it, even when the student opted in (FE-EST-42), and
 * neither are attempts or results.
 */
export type PublicProfileView =
    | { username: string; isPrivate: true }
    | {
        username: string;
        isPrivate: false;
        avatarUrl: string | null;
        badges: { name: string; iconUrl: string | null }[];
        positions: { label: string; rank: number }[];
        customTests: { title: string; href: string }[];
    };

/** Only web addresses are rendered as images. */
/** Only http(s) or same-site image URLs are shown. */
export function imageUrl(url: string | null | undefined): string | null {
    return url && /^(https?:\/\/|\/)/.test(url) ? url : null;
}

export function toPublicProfileView(profile: PublicProfile): PublicProfileView {
    if (!profile.profilePublic) return { username: profile.username, isPrivate: true };
    return {
        username: profile.username,
        isPrivate: false,
        avatarUrl: imageUrl(profile.profilePicture),
        badges: (profile.badges ?? []).map(badge => ({ name: badge.name, iconUrl: imageUrl(badge.iconUrl) })),
        positions: (profile.leaderboardPositions ?? []).map(position => ({
            label: position.leaderboardType === "GLOBAL" ? "Global" : position.subjectName ?? "Subject",
            rank: position.rank,
        })),
        customTests: (profile.customTests ?? []).map(test => ({
            title: test.title,
            href: new URL(test.uri, "http://localhost").pathname,
        })),
    };
}

/** FE-COM-02, home page: a featured test's title, subject and type, linking to its detail page. */
export type FeaturedTestView = { href: string; title: string; subjectName: string | null; type: TestType };

export function toFeaturedTestView(test: FeaturedTest): FeaturedTestView {
    // The projection has no `uri`; the `self` link is absolute and may be templated (`{?projection}`).
    const self = test.link("self")?.href.replace(/\{[^}]*}$/, "") ?? "";
    return {
        href: new URL(self, "http://localhost").pathname,
        title: test.title,
        subjectName: test.subject?.name ?? null,
        type: test.testType,
    };
}

/** FE-COM-02, home page: position, username and score of a top-5 entry. */
export type LeaderboardSummaryView = { position: number; username: string; score: number };

export function toLeaderboardSummaryView(entry: LeaderboardSummary): LeaderboardSummaryView {
    return { position: entry.rank, username: entry.username ?? "Anonymous student", score: entry.score };
}
