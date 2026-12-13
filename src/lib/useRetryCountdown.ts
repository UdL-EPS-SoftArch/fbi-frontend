import { useEffect, useState } from "react";
import type { ApiError } from "@/api/apiError";

/** Seconds left before the user may try again after a rate limit; 0 when free to retry. */
export function useRetryCountdown(error: ApiError | null): number {
    const retryAt = error?.status === 429 ? error.retryAt : undefined;
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (retryAt === undefined) return;
        const timer = setInterval(() => {
            setNow(Date.now());
            if (Date.now() >= retryAt) clearInterval(timer);
        }, 250);
        return () => clearInterval(timer);
    }, [retryAt]);

    if (retryAt === undefined) return 0;
    // `now` may predate this error until the first tick, hence the upper bound.
    return Math.max(0, Math.min(error?.retryAfter ?? 0, Math.ceil((retryAt - now) / 1000)));
}
