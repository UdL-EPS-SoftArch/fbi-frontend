import { Resource } from "halfred";

/** Context 2.4.4 (values as serialized by the backend enums). */
export type TestStatus = "DRAFT" | "PUBLISHED" | "WITHDRAWN";
export type TestType = "OFFICIAL" | "CUSTOM";
export type TestDifficulty = "EASY" | "MEDIUM" | "HARD";

export interface TestEntity {
    uri?: string;
    title: string;
    description?: string;
    difficulty?: TestDifficulty | null;
    /** At most 5 tags of at most 30 characters; stored lowercase. */
    tags?: string[];
    year?: number;
    /** Official tests: where the content comes from, e.g. "Final exam, June 2025" (at most 200 characters). */
    source?: string | null;
    testType: TestType;
    status: TestStatus;
    isPublic: boolean;
    /** Read-only: sum of the question scores. */
    maxScore?: number;
    /** Read-only ISO-8601 instants. */
    publishedAt?: string;
    validatedAt?: string | null;
    /** Read-only username of the administrator who reviewed the draft. */
    validatedBy?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

/** Relations are sent as URIs (`/subjects/1`); the author is set by the server. */
export type TestInput = Pick<TestEntity, "title" | "description" | "difficulty" | "tags" | "year" | "source"> &
    Partial<Pick<TestEntity, "testType" | "status" | "isPublic">> & {
    subject: string;
};

export type CustomTestInput = Pick<TestInput, "title" | "subject" | "description" | "difficulty" | "tags">;

export type Test = TestEntity & Resource;

/** A row of the authenticated author's HAL summary at `/tests/search/myTests?summary=true`. */
export type MyTest = Pick<TestEntity, "title" | "status" | "isPublic"> & {
    subjectName: string;
    updatedAt: string | null;
    submittedAttemptCount: number;
} & Resource;

/**
 * `?projection=testDetail` (US-COM-05): the public fields of a test. The backend never puts questions,
 * answer options or correct answers in it; `authorName` is only set for custom tests.
 */
export interface TestDetailEntity {
    title: string;
    subject?: { name: string; _links?: { self?: { href: string } } } | null;
    year?: number | null;
    testType: TestType;
    difficulty?: TestDifficulty | null;
    tags?: string[] | null;
    questionCount: number;
    authorName?: string | null;
}

export type TestDetail = TestDetailEntity & Resource;

/** A row of `/tests/search/catalog?projection=catalogTest` (US-COM-03). It has no `uri`: use its self link. */
export interface CatalogTestEntity {
    title: string;
    testType: TestType;
    year?: number | null;
    subject?: { name: string } | null;
    questionCount: number;
}

export type CatalogTest = CatalogTestEntity & Resource;

/** Filters of `/tests/search/catalog` (US-COM-04); `subject` is the subject's URI. */
export interface CatalogQuery {
    text?: string;
    subject?: string;
    type?: TestType;
    difficulty?: TestDifficulty;
    tags?: string[];
    /** Most completed attempts first (`catalogByPopularity`) instead of newest first. */
    popular?: boolean;
}

/**
 * `/featuredTests` (US-COM-02, US-ADM-36): the administrator's selection or, without one, the backend's
 * fallback list. Only these fields are sent; the detail page is reached through the `self` link.
 */
export interface FeaturedTestEntity {
    title: string;
    testType: TestType;
    subject?: { name: string } | null;
}

export type FeaturedTest = FeaturedTestEntity & Resource;
