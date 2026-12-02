import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Question } from "@/types/question";
import type { Report, ReportInput, ReportStatus } from "@/types/report";
import type { Test } from "@/types/test";
import type { User } from "@/types/user";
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

    // HAL links (test/question may be absent for platform reports)
    getReportReporter(report: Report): Promise<User> { return this.followOne<User>(report, "reporter"); }
    getReportTest(report: Report): Promise<Test> { return this.followOne<Test>(report, "test"); }
    getReportQuestion(report: Report): Promise<Question> { return this.followOne<Question>(report, "question"); }
    getReportResolvedBy(report: Report): Promise<User> { return this.followOne<User>(report, "resolvedBy"); }
}
