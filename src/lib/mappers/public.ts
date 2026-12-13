import type { Leaderboard, LeaderboardSummary } from "@/types/leaderboard";
import type { Subject } from "@/types/subject";
import type { CatalogTest, FeaturedTest, Test, TestDetail, TestDifficulty, TestType } from "@/types/test";
import type { User } from "@/types/user";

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
 * FE-COM-08, public profile: username and avatar (badges, positions and published tests are
 * added by that story). Email and full name are never part of it, even when the backend sends them
 * to the owner or an administrator.
 */
export type PublicProfileView = { username: string; avatarUrl: string | null };

export function toPublicProfileView(user: User & { profilePicture?: string | null }): PublicProfileView {
    return { username: user.username, avatarUrl: user.profilePicture ?? null };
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
