/** `/login?returnTo=<current path>`, used after a 401 on a protected page. */
export function loginPath(returnTo: string): string {
    return `/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** Only relative paths on this site are accepted (no open redirect). */
export function safeReturnTo(value: string): string | null {
    return /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : null;
}
