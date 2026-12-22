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

/** `/users/register?returnTo=<page>`, so the visitor can come back after creating the account. */
export function registerPath(returnTo: string): string {
    return `/users/register?returnTo=${encodeURIComponent(returnTo)}`;
}
