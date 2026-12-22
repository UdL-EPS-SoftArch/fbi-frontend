import type { ApiError } from "@/api/apiError";

/** What the backend says when a login fails (`code` of `LoginFailureEntryPoint`), in the words of the interface. */
const LOGIN_FAILURES: Record<string, string> = {
    // One message for a wrong username, a wrong email and a wrong password: nothing tells which one it was.
    BAD_CREDENTIALS: "Incorrect username or password",
    ACCOUNT_SUSPENDED: "Your account is suspended",
    EMAIL_NOT_VERIFIED: "Verify your email",
    SESSION_EXPIRED: "Your session has ended, please log in again",
};

/** Failures of the login that have their own `code`; the rest (network, 5xx, other 429) are not login specific. */
export const LOGIN_LOCKED = "TOO_MANY_LOGIN_ATTEMPTS";
export const LOGIN_UNVERIFIED = "EMAIL_NOT_VERIFIED";

/** The message to show for a failed login, or `null` when the failure is not one the login knows. */
export function loginFailureMessage(error: ApiError): string | null {
    // A throttled account shows the backend's own text, which says how long to wait.
    if (error.code === LOGIN_LOCKED) return error.message;
    return LOGIN_FAILURES[error.code] ?? null;
}
