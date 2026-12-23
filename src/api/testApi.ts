import type { PublicationRequirement } from "./apiError";
import type { Resource } from "halfred";
import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Subject } from "@/types/subject";
import type { CatalogQuery, CatalogTest, CustomTestInput, FeaturedTest, MyTest, Test, TestDetail, TestInput, TestStatus } from "@/types/test";
import type { User } from "@/types/user";
import { getHal, mergeHal, mergeHalArray, patchHal, postHal } from "./halClient";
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
    async validateOfficialDraft(id: string): Promise<void> {
        await postHal("/test-validations", { test: `/tests/${id}` }, this.authProvider);
    }

    createTest(test: TestInput): Promise<Test> { return this.create(test); }
    createCustomTest({ title, subject, description, difficulty, tags }: CustomTestInput): Promise<Test> {
        return this.create({ title, subject, description, difficulty, tags, testType: "CUSTOM", status: "DRAFT", isPublic: false });
    }
    updateTest(test: Test | string, changes: Partial<TestInput>, etag?: string): Promise<Test> {
        return this.update(test, changes, etag);
    }
    publish(id: string, isPublic: boolean): Promise<Test> {
        return this.updateTest(id, { status: "PUBLISHED", isPublic });
    }
    setVisibility(id: string, isPublic: boolean): Promise<Test> {
        return this.updateTest(id, { isPublic });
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
     * The public catalog (US-COM-03, US-COM-04): published public tests only, filtered by the backend.
     * Every filter is optional and they are combined; the keyword ignores case and accents. Newest first,
     * or most completed attempts first with `popular`. The `catalogTest` projection brings the subject
     * name and the number of questions in one request.
     */
    async getCatalog(filters: CatalogQuery = {}, params?: PageParams): Promise<PageResult<CatalogTest>> {
        const args: Record<string, string> = { projection: "catalogTest" };
        if (filters.text) args.text = filters.text;
        if (filters.subject) args.subject = filters.subject;
        if (filters.type) args.type = filters.type;
        if (filters.difficulty) args.difficulty = filters.difficulty;
        // Spring splits a comma-separated value into the list of tags; a test matches ANY of them.
        if (filters.tags?.length) args.tags = filters.tags.join(",");
        const page = filters.popular
            // The popularity query sorts by itself: a sort parameter would be added after its ORDER BY.
            ? await this.search("catalogByPopularity", args, { ...params, sort: undefined })
            : await this.search("catalog", args, { sort: ["publishedAt,desc", "id,desc"], ...params });
        return page as unknown as PageResult<CatalogTest>;
    }

    getPublicTestsBySubject(subjectId: string, params?: PageParams): Promise<PageResult<Test>> {
        return this.search("findPublicPublishedBySubject", { subject: `/subjects/${subjectId}` }, params);
    }

    getOfficialTestsBySubject(subject: Subject, params?: PageParams): Promise<PageResult<OfficialTestListEntry>> {
        return this.search("adminBySubject", { subject: subject.uri ?? subject.link("self").href, type: "OFFICIAL" }, params);
    }

    /**
     * Publishes an official draft (US-ADM-12). The backend refuses a draft that no administrator has validated
     * with a 400 unless the request carries `confirmed=true`, sent once the administrator accepts the warning.
     */
    async publishOfficialTest(id: string, confirmed = false): Promise<Test> {
        const path = `/tests/${id}`;
        const changes = { status: "PUBLISHED", isPublic: true };
        const resource = await patchHal(confirmed ? `${path}?confirmed=true` : path, changes, this.authProvider);
        return mergeHal<Test>(resource ?? await getHal(path, this.authProvider));
    }

    async getPublicationCheck(id: string): Promise<{ publishable: boolean; requirements: PublicationRequirement[] }> {
        const test = await this.getTestById(id);
        return mergeHal(await getHal(test.link("publicationCheck").href, this.authProvider));
    }

    // HAL links
    getCustomTestEdit(test: Test): Promise<CustomTestEdit> {
        return this.followOne<CustomTestEdit>(test, "customTestEdit");
    }
    getTestSubject(test: Test): Promise<Subject> { return this.followOne<Subject>(test, "subject"); }
    getTestAuthor(test: Test): Promise<User> { return this.followOne<User>(test, "author"); }
}
