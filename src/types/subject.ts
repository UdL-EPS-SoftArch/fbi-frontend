import { Resource } from "halfred";

export interface SubjectEntity {
    uri?: string;
    name: string;
    description?: string;
    active?: boolean;
    /** Read-only, computed by the backend. */
    publishedTestCount?: number;
    /** Read-only ISO-8601 instants. */
    createdAt?: string;
    updatedAt?: string;
}

export type Subject = SubjectEntity & Resource;
