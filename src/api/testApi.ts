import type { Resource } from "halfred";
import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Subject } from "@/types/subject";
import type { CatalogTest, CustomTestInput, FeaturedTest, MyTest, Test, TestDetail, TestInput, TestStatus } from "@/types/test";
import type { User } from "@/types/user";
import { getHal, mergeHal, mergeHalArray } from "./halClient";
import { HalService } from "./halService";

type CustomTestEdit = { submittedAttemptCount: number } & Resource;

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
    /** Public: at most 6 featured tests, or the backend's fallback list (FE-COM-02). */
    async getFeaturedTests(): Promise<FeaturedTest[]> {
        const resource = await getHal("/featuredTests", this.authProvider);
        return mergeHalArray<FeaturedTest>(resource.embeddedArray("tests") || []);
    }
    createTest(test: TestInput): Promise<Test> { return this.create(test); }
    createCustomTest({ title, subject, description, difficulty, tags }: CustomTestInput): Promise<Test> {
        return this.create({ title, subject, description, difficulty, tags, testType: "CUSTOM", status: "DRAFT", isPublic: false });
    }
    updateTest(test: Test | string, changes: Partial<TestInput>, etag?: string): Promise<Test> {
        return this.update(test, changes, etag);
    }
    replaceTest(test: Test | string, payload: TestInput): Promise<Test> { return this.replace(test, payload); }
    deleteTest(test: Test | string): Promise<void> { return this.remove(test); }

    // Backend searches
    getMyTests(status?: TestStatus, params?: PageParams): Promise<PageResult<MyTest>> {
        return this.search<MyTest>("myTests", { summary: "true", ...(status && { status }) }, params);
    }

    getTestsByAuthor(author: User, params?: PageParams): Promise<PageResult<Test>> {
        return this.search("findByAuthor", { user: author.uri ?? "" }, params);
    }
    searchTests(text: string, params?: PageParams): Promise<PageResult<Test>> {
        return this.search("findByTitleContaining", { text }, params);
    }
    /** Published and public tests of the subject, as the backend filters them (FE-COM-01). */
    /**
     * The public catalog (US-COM-03): published public tests only, filtered by the backend, newest first.
     * The `catalogTest` projection brings the subject name and the number of questions in one request.
     */
    async getCatalog(params?: PageParams): Promise<PageResult<CatalogTest>> {
        const page = await this.search("catalog", { projection: "catalogTest" }, {
            sort: ["publishedAt,desc", "id,desc"], ...params,
        });
        return page as unknown as PageResult<CatalogTest>;
    }

    getPublicTestsBySubject(subjectId: string, params?: PageParams): Promise<PageResult<Test>> {
        return this.search("findPublicPublishedBySubject", { subject: `/subjects/${subjectId}` }, params);
    }

    getOfficialTestsBySubject(subject: Subject, params?: PageParams): Promise<PageResult<OfficialTestListEntry>> {
        return this.search("adminBySubject", { subject: subject.uri ?? subject.link("self").href, type: "OFFICIAL" }, params);
    }

    publishOfficialTest(id: string): Promise<Test> {
        return this.updateTest(id, { status: "PUBLISHED", isPublic: true });
    }

    // HAL links
    getCustomTestEdit(test: Test): Promise<CustomTestEdit> {
        return this.followOne<CustomTestEdit>(test, "customTestEdit");
    }
    getTestSubject(test: Test): Promise<Subject> { return this.followOne<Subject>(test, "subject"); }
    getTestAuthor(test: Test): Promise<User> { return this.followOne<User>(test, "author"); }
}
