"use client";

import type { ApiError } from "@/api/apiError";
import { Button } from "@/components/ui/button";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type Props = {
    error: ApiError | null;
    /** Offered for network/5xx failures, and for a 429 once the countdown ends. */
    onRetry?: () => void;
    /** Fields that already display their own error, so it is not repeated here. */
    shownFields?: readonly string[];
};

export function FormError({ error, onRetry, shownFields = [] }: Props) {
    const secondsLeft = useRetryCountdown(error);
    if (!error) return null;

    const rateLimited = error.status === 429;
    let message = error.userMessage;
    if (rateLimited) {
        message = secondsLeft > 0
            ? `Too many requests, please try again in ${secondsLeft} seconds`
            : "You can try again now.";
    }
    const otherFields = Object.entries(error.fieldErrors).filter(([field]) => !shownFields.includes(field));
    const canRetry = onRetry && (error.isUnexpected || (rateLimited && secondsLeft === 0));

    return (
        <div role="alert"
             className="w-full rounded-md border border-red-300 bg-red-50 p-3 text-left text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
            <p>{message}</p>
            {otherFields.length > 0 && (
                <ul className="mt-1 list-disc pl-5">
                    {otherFields.map(([field, detail]) => <li key={field}>{field}: {detail}</li>)}
                </ul>
            )}
            {canRetry && (
                <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onRetry}>
                    Try again
                </Button>
            )}
        </div>
    );
}
