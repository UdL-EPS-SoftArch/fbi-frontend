import { deleteCookie, setCookie } from "cookies-next";

/** Where the Basic authorization header of the logged-in user is kept (see docs/Frontend-Security.md). */
const AUTH_KEY = "MYAPP_AUTH";

export function storeCredentials(authorization: string): void {
    setCookie(AUTH_KEY, authorization, {
        path: "/",
        secure: true,
        sameSite: "strict",
        httpOnly: false,
    });
}

/** Removes every copy the client may keep: the cookie and the `localStorage` fallback. */
export function clearCredentials(): void {
    deleteCookie(AUTH_KEY, { path: "/" });
    localStorage.removeItem(AUTH_KEY);
}
