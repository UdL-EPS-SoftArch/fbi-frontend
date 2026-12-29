/** `/login?returnTo=<current path>`, used after a 401 on a protected page. */
export function loginPath(returnTo: string): string {
    return `/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** Only relative paths on this site are accepted (no open redirect). */
export function safeReturnTo(value: string): string | null {
    return /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : null;
}

/** What visitors read when a restricted action or page needs an account (dialog and login page). */
export const ACCOUNT_REQUIRED_MESSAGE = "You need an account to continue";

/** `/register?returnTo=<page>`, so the visitor can come back after creating the account. */
export function registerPath(returnTo: string): string {
    return `/register?returnTo=${encodeURIComponent(returnTo)}`;
}

/** The page to open after logging in: `value` when it is a path of this site, the home page otherwise. */
export function sanitizeReturnTo(value: string | null | undefined): string {
    return (value != null ? safeReturnTo(value) : null) ?? "/";
}
