import type { Resource } from "halfred";
import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Subject } from "@/types/subject";
import type { Test, TestDetail, TestInput } from "@/types/test";
import type { User } from "@/types/user";
import { getHal, mergeHal } from "./halClient";
import { HalService } from "./halService";

type OfficialTestListEntry = Pick<Test, "title" | "status"> & Resource;

export class TestService extends HalService<Test> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "tests");
    }

    getTests(params?: PageParams): Promise<PageResult<Test>> { return this.list(params); }
    getTestById(id: string): Promise<Test> { return this.getById(id); }
    /** Public fields only (FE-COM-05): never questions, options or correct answers. */
    async getTestDetail(id: string): Promise<TestDetail> {
        return mergeHal<TestDetail>(await getHal(`/tests/${id}?projection=testDetail`, this.authProvider));
    }
    createTest(test: TestInput): Promise<Test> { return this.create(test); }
    updateTest(test: Test | string, changes: Partial<TestInput>): Promise<Test> {
        return this.update(test, changes);
    }
    replaceTest(test: Test | string, payload: TestInput): Promise<Test> { return this.replace(test, payload); }
    deleteTest(test: Test | string): Promise<void> { return this.remove(test); }

    // Backend searches
    getTestsByAuthor(author: User, params?: PageParams): Promise<PageResult<Test>> {
        return this.search("findByAuthor", { user: author.uri ?? "" }, params);
    }
    searchTests(text: string, params?: PageParams): Promise<PageResult<Test>> {
        return this.search("findByTitleContaining", { text }, params);
    }

    getOfficialTestsBySubject(subject: Subject, params?: PageParams): Promise<PageResult<OfficialTestListEntry>> {
        return this.search("adminBySubject", { subject: subject.uri ?? subject.link("self").href, type: "OFFICIAL" }, params);
    }

    publishOfficialTest(id: string): Promise<Test> {
        return this.updateTest(id, { status: "PUBLISHED", isPublic: true });
    }

    // HAL links
    getTestSubject(test: Test): Promise<Subject> { return this.followOne<Subject>(test, "subject"); }
    getTestAuthor(test: Test): Promise<User> { return this.followOne<User>(test, "author"); }
}
