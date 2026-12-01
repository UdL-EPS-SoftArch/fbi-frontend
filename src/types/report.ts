import { Resource } from "halfred";

/** Context 2.4.1 (values as serialized by the backend enum). */
export type ReportStatus = "PENDING" | "IN_REVIEW" | "RESOLVED" | "DISMISSED";

export interface ReportEntity {
    uri?: string;
    reason: string;
    description?: string;
    status: ReportStatus;
    createdAt?: string;
    resolvedAt?: string;
}

/**
 * `test` and `question` are optional: neither for a platform problem, `test`
 * only for a test report, both for a question report. The reporter comes from
 * the session.
 */
export type ReportInput = Pick<ReportEntity, "reason" | "description"> & {
    test?: string;
    question?: string;
};

export type Report = ReportEntity & Resource;
