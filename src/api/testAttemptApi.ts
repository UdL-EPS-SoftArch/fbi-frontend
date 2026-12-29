import { ApiError } from "@/api/apiError";
import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Test } from "@/types/test";
import type { TestAttempt, TestAttemptInput, TestAttemptStatus, TestHistory, TestProgress } from "@/types/testAttempt";
import type { User } from "@/types/user";
import { getHal } from "./halClient";
import { HalService, readPages } from "./halService";

/**
 * Grading and submission timestamps are server-side (Context 2.4.3), so
 * clients create attempts and change only `status` (submit / abandon).
 * Attempts are never deleted (Context 2.4.5).
 */
export class TestAttemptService extends HalService<TestAttempt> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "testAttempts");
    }

    getTestAttempts(params?: PageParams): Promise<PageResult<TestAttempt>> { return this.list(params); }
    getTestAttemptById(id: string): Promise<TestAttempt> { return this.getById(id); }
    startTestAttempt(attempt: TestAttemptInput): Promise<TestAttempt> { return this.create(attempt); }
    setTestAttemptStatus(attempt: TestAttempt | string, status: TestAttemptStatus): Promise<TestAttempt> {
        return this.update(attempt, { status });
    }

    /**
     * Submits the attempt so the server grades it. The body is only the status on purpose: the backend
     * then treats a repeated submission of an already submitted attempt as done instead of a conflict.
     */
    submit(attemptId: string): Promise<TestAttempt> {
        return this.setTestAttemptStatus(attemptId, "SUBMITTED");
    }

    // Backend searches
    getTestAttemptsByUser(user: User, params?: PageParams): Promise<PageResult<TestAttempt>> {
        return this.search("findByUser", { user: user.uri ?? "" }, params);
    }
    getTestAttemptsByTest(test: Test, params?: PageParams): Promise<PageResult<TestAttempt>> {
        return this.search("findByTest", { test: test.uri ?? "" }, params);
    }

    /**
     * The authenticated user's submitted attempts, newest first (US-EST-24). The `testHistory` projection
     * has the subject and test names but not the maximum score, and the search leaves `maxScore` empty,
     * so each attempt of the page is also read by id (in parallel) for it.
     */
    async getMyHistory(params: PageParams): Promise<PageResult<TestHistory & { maxScore?: number }>> {
        const history = await this.search<TestHistory>("myHistory", { projection: "testHistory" }, params);
        const items = await Promise.all(history.items.map(async row => {
            // Self links may be templated (`/testAttempts/1{?projection}`).
            const id = row.link("self").href.replace(/\{[^}]*}$/, "").match(/\/testAttempts\/(\d+)$/)?.[1];
            const attempt = id ? await this.getById(id).catch((error: unknown) => {
                // Without it the row still shows, only without the maximum.
                if (error instanceof ApiError && (error.status === 403 || error.status === 404)) return null;
                throw error;
            }) : null;
            return Object.assign(row, { maxScore: attempt?.maxScore });
        }));
        return { ...history, items };
    }

    /** How many attempts the authenticated user has submitted (one small request). */
    async countMySubmitted(): Promise<number> {
        const history = await this.search("myHistory", { projection: "testHistory" }, { page: 0, size: 1 });
        return history.page.totalElements;
    }

    /** The user's submitted attempts and best score on one test, or `null` if none was submitted. */
    async getMyProgressOnTest(testUri: string): Promise<TestProgress | null> {
        const query = new URLSearchParams({ test: testUri });
        const resource = await getHal(`/testAttempts/search/myProgress?${query}`, this.authProvider);
        const rows = (resource.original().tests as TestProgress[] | undefined) ?? [];
        return rows.find(row => `/tests/${row.testId}` === testUri) ?? null;
    }

    /**
     * Whether `user` has an attempt in progress on the test. `findByUser` is used (not `findByTest`)
     * because administrators get everyone's attempts from `findByTest`.
     */
    async hasAttemptInProgress(user: User, testUri: string): Promise<boolean> {
        const { items } = await this.getTestAttemptsByUser(user, { size: 100, sort: ["startedAt,desc"] });
        for (const attempt of items.filter(item => item.status === "IN_PROGRESS")) {
            if ((await this.getTestAttemptTest(attempt)).uri === testUri) return true;
        }
        return false;
    }

    /**
     * The submitted attempts of a student on one test. Only for students: `findByTest` gives a student
     * their own attempts, but administrators everyone's.
     */
    async getMySubmittedAttemptsOnTest(testUri: string): Promise<TestAttempt[]> {
        const submitted: TestAttempt[] = [];
        const load = (page: number) => this.search("findByTest", { test: testUri }, { page, size: 100, sort: ["id,asc"] });
        for await (const attempts of readPages(load)) {
            submitted.push(...attempts.filter(attempt => attempt.status === "SUBMITTED"));
        }
        return submitted;
    }

    async countSubmittedRegularAttempts(testUri: string): Promise<number> {
        let count = 0;
        const load = (page: number) => this.search("findByTest", { test: testUri }, { page, size: 100, sort: ["id,asc"] });
        for await (const attempts of readPages(load)) {
            count += attempts.filter(attempt => attempt.status === "SUBMITTED" && attempt.attemptType === "REGULAR").length;
        }
        return count;
    }

    /**
     * The user's attempt in progress on the test, or `null`. `findByUser` is used (not `findByTest`)
     * because administrators get everyone's attempts from `findByTest`.
     */
    /**
     * The user's attempts in progress with their test, newest first (FE-EST-45). Like
     * `findMyAttemptInProgress`, it reads the latest 100 attempts. Attempts whose test the user can
     * no longer see are left out: they can't be continued from a page.
     */
    async getMyAttemptsInProgress(user: User): Promise<{ attempt: TestAttempt; test: Test }[]> {
        const { items } = await this.getTestAttemptsByUser(user, { size: 100, sort: ["startedAt,desc"] });
        const rows = await Promise.all(items.filter(item => item.status === "IN_PROGRESS").map(async attempt => {
            try {
                return { attempt, test: await this.getTestAttemptTest(attempt) };
            } catch (error) {
                if (error instanceof ApiError && (error.status === 404 || error.status === 403)) return null;
                throw error;
            }
        }));
        return rows.filter(row => row !== null);
    }

    async findMyAttemptInProgress(user: User, testUri: string): Promise<TestAttempt | null> {
        const { items } = await this.getTestAttemptsByUser(user, { size: 100, sort: ["startedAt,desc"] });
        for (const attempt of items.filter(item => item.status === "IN_PROGRESS")) {
            try {
                if ((await this.getTestAttemptTest(attempt)).uri === testUri) return attempt;
            } catch (error) {
                // Tests the user can no longer see (e.g. withdrawn) answer 404: they are not this one.
                if (!(error instanceof ApiError && error.status === 404)) throw error;
            }
        }
        return null;
    }

    // HAL links
    getTestAttemptTest(attempt: TestAttempt): Promise<Test> { return this.followOne<Test>(attempt, "test"); }
    getTestAttemptUser(attempt: TestAttempt): Promise<User> { return this.followOne<User>(attempt, "user"); }
}
