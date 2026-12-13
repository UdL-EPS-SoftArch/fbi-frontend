import type { Resource } from "halfred";
import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Question } from "@/types/question";
import type { Report, ReportInput, ReportStatus } from "@/types/report";
import type { Test } from "@/types/test";
import type { User } from "@/types/user";
import { ApiError } from "./apiError";
import { HalService } from "./halService";

/**
 * Users create reports; only administrators change status/resolution
 * (Context 2.4.1). Reports are never deleted.
 */
export class ReportService extends HalService<Report> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "reports");
    }

    getReports(params?: PageParams): Promise<PageResult<Report>> { return this.list(params); }
    getReportById(id: string): Promise<Report> { return this.getById(id); }
    createReport(report: ReportInput): Promise<Report> { return this.create(report); }
    /** Admin only. `resolvedBy`/`resolvedAt` are set by the server on close. */
    setReportStatus(report: Report | string, status: ReportStatus): Promise<Report> {
        return this.update(report, { status });
    }

    // Backend searches
    getReportsByReporter(user: User, params?: PageParams): Promise<PageResult<Report>> {
        return this.search("findByReporter", { user: user.uri ?? "" }, params);
    }

    async getPendingCounts(): Promise<{ contentReports: number; platformProblems: number }> {
        const counts = { contentReports: 0, platformProblems: 0 };
        const openStatuses = ["PENDING", "IN_REVIEW"] as const;

        for (const status of openStatuses) {
            let pageNumber = 0;
            let totalPages: number;
            do {
                const { items, page } = await this.search("findByStatus", { status }, {
                    page: pageNumber,
                    size: 25,
                    sort: ["id,asc"],
                });
                const contentReports = await Promise.all(items.map(report => this.isContentReport(report)));
                const contentCount = contentReports.filter(Boolean).length;
                counts.contentReports += contentCount;
                counts.platformProblems += items.length - contentCount;
                totalPages = page.totalPages;
                pageNumber++;
            } while (pageNumber < totalPages);
        }
        return counts;
    }

    private async isContentReport(report: Report): Promise<boolean> {
        // Spring Data REST advertises these links even when the relation is empty.
        async function exists(load: () => Promise<Resource>): Promise<boolean> {
            try {
                await load();
                return true;
            } catch (error) {
                if (error instanceof ApiError && error.status === 404) return false;
                throw error;
            }
        }

        return await exists(() => this.getReportTest(report))
            || await exists(() => this.getReportQuestion(report));
    }

    // HAL links
    getReportReporter(report: Report): Promise<User> { return this.followOne<User>(report, "reporter"); }
    getReportTest(report: Report): Promise<Test> { return this.followOne<Test>(report, "test"); }
    getReportQuestion(report: Report): Promise<Question> { return this.followOne<Question>(report, "question"); }
    getReportResolvedBy(report: Report): Promise<User> { return this.followOne<User>(report, "resolvedBy"); }
}
