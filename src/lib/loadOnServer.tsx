import type { ReactElement } from "react";
import { notFound, redirect } from "next/navigation";
import { ApiError, DEFAULT_RETRY_AFTER } from "@/api/apiError";
import { ServerRateLimit } from "@/app/components/serverRateLimit";
import { loginPath } from "./returnTo";

type Loaded<T> = { ok: true; data: T } | { ok: false; fallback: ReactElement };

/**
 * Shared error response for Server Components (`error.tsx` cannot see the status
 * in production). Network and 5xx failures are rethrown to `error.tsx`.
 *
 * @param path the current page, used as `returnTo` after a 401
 */
export async function loadOnServer<T>(path: string, load: () => Promise<T>): Promise<Loaded<T>> {
    try {
        return { ok: true, data: await load() };
    } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        if (error.status === 401) redirect(loginPath(path));
        if (error.status === 403) redirect("/forbidden");
        if (error.status === 404) notFound();
        if (error.status === 429) {
            return { ok: false, fallback: <ServerRateLimit retryAfter={error.retryAfter ?? DEFAULT_RETRY_AFTER}/> };
        }
        throw error;
    }
}
