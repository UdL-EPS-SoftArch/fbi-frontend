import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Test } from "@/types/test";
import type { TestAttempt, TestAttemptInput, TestAttemptStatus } from "@/types/testAttempt";
import type { User } from "@/types/user";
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

    // Backend searches
    getTestAttemptsByUser(user: User, params?: PageParams): Promise<PageResult<TestAttempt>> {
        return this.search("findByUser", { user: user.uri ?? "" }, params);
    }
    getTestAttemptsByTest(test: Test, params?: PageParams): Promise<PageResult<TestAttempt>> {
        return this.search("findByTest", { test: test.uri ?? "" }, params);
    }

    async countSubmittedRegularAttempts(testUri: string): Promise<number> {
        let count = 0;
        const load = (page: number) => this.search("findByTest", { test: testUri }, { page, size: 100, sort: ["id,asc"] });
        for await (const attempts of readPages(load)) {
            count += attempts.filter(attempt => attempt.status === "SUBMITTED" && attempt.attemptType === "REGULAR").length;
        }
        return count;
    }

    // HAL links
    getTestAttemptTest(attempt: TestAttempt): Promise<Test> { return this.followOne<Test>(attempt, "test"); }
    getTestAttemptUser(attempt: TestAttempt): Promise<User> { return this.followOne<User>(attempt, "user"); }
}
