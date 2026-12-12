import { cache } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { toApiError } from "@/api/apiError";
import { UsersService } from "@/api/userApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { loginPath } from "@/lib/returnTo";
import { isAdmin } from "@/lib/roles";
import type { User } from "@/types/user";

/**
 * Guards for Server Components. Call them at the top of a page, before fetching any data, so that
 * nothing private is loaded for an unauthorized user. The backend still enforces everything;
 * these only send the user to the right place.
 */

async function getSessionUser(): Promise<User | null> {
    try {
        return await new UsersService(serverAuthProvider).getCurrentUser();
    } catch (error) {
        unstable_rethrow(error);
        const failure = toApiError(error);
        if (failure.status === 401) return null;
        throw failure;
    }
}

/** For public pages that change for a logged-in user: the user, or `null` for a visitor. */
export const getOptionalUser = cache(getSessionUser);

/** Returns the logged-in user (checked against `/identity`) or sends the visitor to the login page. */
export async function requireUser(returnTo: string): Promise<User> {
    const user = await getSessionUser();
    if (!user) redirect(loginPath(returnTo));
    return user;
}

/** Requires an administrator and shares the identity check between the layout and page. */
export const requireAdmin = cache(async function requireAdmin(): Promise<User> {
    const user = await getSessionUser();
    if (!user || !isAdmin(user)) redirect("/forbidden");
    return user;
});
