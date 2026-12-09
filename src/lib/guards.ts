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
 *
 * `returnTo` is the (relative) path to come back to after logging in.
 */

/** Returns the logged-in user (checked against `/identity`) or sends the visitor to the login page. */
export async function requireUser(returnTo: string): Promise<User> {
    let user: User | null = null;
    try {
        user = await new UsersService(serverAuthProvider).getCurrentUser();
    } catch (error) {
        unstable_rethrow(error);
        const failure = toApiError(error);
        // Stored credentials the backend does not accept are the same as no credentials.
        if (failure.status !== 401) throw failure;
    }
    if (!user) redirect(loginPath(returnTo));
    return user;
}

/** Like `requireUser`, and shows "Not authorized" to a logged-in user who is not an administrator. */
export async function requireAdmin(returnTo: string): Promise<User> {
    const user = await requireUser(returnTo);
    if (!isAdmin(user)) redirect("/forbidden");
    return user;
}
