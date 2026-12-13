/** Spring Data REST `page` block of a paginated HAL collection. */
export interface PageMetadata {
    size: number;
    totalElements: number;
    totalPages: number;
    /** Zero-based page index. */
    number: number;
}

export interface PageResult<T> {
    items: T[];
    page: PageMetadata;
}

export interface PageParams {
    /** Zero-based page index. */
    page?: number;
    size?: number;
    /** Spring sort expressions, e.g. `["created,desc"]`. */
    sort?: string[];
}
