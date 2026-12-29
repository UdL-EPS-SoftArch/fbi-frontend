/** Backend field name -> message. */
export type FieldErrors = Record<string, string>;

export type PublicationRequirement = {
    code: string;
    passed: boolean;
    message: string;
    target?: { type?: "TEST" | "QUESTION"; field?: string | null; number?: number | null; uri?: string | null };
};

/** Used for a 429 whose `Retry-After` header is missing or not readable (CORS). */
export const DEFAULT_RETRY_AFTER = 60;

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

const DEFAULT_MESSAGES: Record<number, string> = {
    400: "Please check the information you entered.",
    401: "Please log in to continue.",
    403: "You are not authorized to do this.",
    404: "We could not find what you were looking for.",
    409: "This conflicts with existing data.",
    429: "Too many requests, please try again later.",
};

type ApiErrorInit = {
    status: number;
    code?: string;
    message?: string;
    fieldErrors?: FieldErrors;
    retryAfter?: number;
    publicationRequirements?: PublicationRequirement[];
};

/** Every failed backend request. `status` is 0 when the backend could not be reached. */
export class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly fieldErrors: FieldErrors;
    readonly publicationRequirements?: PublicationRequirement[];
    /** Seconds the client was asked to wait. */
    readonly retryAfter?: number;
    /** Epoch milliseconds at which the wait ends. */
    readonly retryAt?: number;

    constructor({ status, code, message, fieldErrors = {}, retryAfter, publicationRequirements }: ApiErrorInit) {
        super(message || DEFAULT_MESSAGES[status] || GENERIC_ERROR_MESSAGE);
        this.name = "ApiError";
        this.status = status;
        this.code = code || (status === 0 ? "NETWORK_ERROR" : `HTTP_${status}`);
        this.fieldErrors = fieldErrors;
        this.publicationRequirements = publicationRequirements;
        this.retryAfter = retryAfter;
        this.retryAt = retryAfter === undefined ? undefined : Date.now() + retryAfter * 1000;
    }

    /** Network failures and 5xx: nothing the user can fix, only try again. */
    get isUnexpected(): boolean {
        return this.status === 0 || this.status >= 500;
    }

    /** Text that is safe to show: server internals are never exposed. */
    get userMessage(): string {
        return this.isUnexpected ? GENERIC_ERROR_MESSAGE : this.message;
    }
}

export function toApiError(error: unknown): ApiError {
    return error instanceof ApiError ? error : new ApiError({ status: 0 });
}

/** `Retry-After` is either a number of seconds or an HTTP date. */
function parseRetryAfter(header: string | null): number | undefined {
    if (!header) return undefined;
    if (/^\d+$/.test(header.trim())) return Number(header);
    const date = Date.parse(header);
    return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

type ErrorBody = {
    code?: unknown;
    message?: unknown;
    errors?: { property?: unknown; field?: unknown; message?: unknown; defaultMessage?: unknown }[];
    requirements?: unknown;
};

const text = (value: unknown): string | undefined => (typeof value === "string" && value ? value : undefined);

function isPublicationRequirement(value: unknown): value is PublicationRequirement {
    if (typeof value !== "object" || value === null) return false;
    const requirement = value as Partial<PublicationRequirement>;
    return typeof requirement.code === "string" && typeof requirement.passed === "boolean"
        && typeof requirement.message === "string";
}

/**
 * Normalizes backend errors and preserves structured validation details.
 */
export async function apiErrorFromResponse(res: Response): Promise<ApiError> {
    let body: ErrorBody = {};
    try {
        body = (await res.json()) ?? {};
    } catch {
        // Empty or non-JSON body (e.g. an HTML error page): fall back to defaults.
    }

    const fieldErrors: FieldErrors = {};
    if (Array.isArray(body.errors)) {
        for (const error of body.errors) {
            const field = text(error?.property) ?? text(error?.field);
            const message = text(error?.message) ?? text(error?.defaultMessage);
            if (field && message) fieldErrors[field] ??= message;
        }
    }

    const retryAfter = parseRetryAfter(res.headers.get("Retry-After"));
    const publicationRequirements = body.code === "PUBLICATION_VALIDATION_FAILED" && Array.isArray(body.requirements)
        ? body.requirements.filter(isPublicationRequirement)
        : undefined;
    return new ApiError({
        status: res.status,
        code: text(body.code),
        message: text(body.message),
        fieldErrors,
        publicationRequirements,
        retryAfter: res.status === 429 ? retryAfter ?? DEFAULT_RETRY_AFTER : retryAfter,
    });
}
