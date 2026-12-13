"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/api/apiError";
import { FormError } from "@/components/ui/form-error";

/** Rate limit hit while rendering a Server Component: count down, then let the user reload. */
export function ServerRateLimit({ retryAfter }: Readonly<{ retryAfter: number }>) {
    const router = useRouter();
    const [error] = useState(() => new ApiError({ status: 429, retryAfter }));

    return (
        <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
            <FormError error={error} onRetry={() => router.refresh()}/>
        </main>
    );
}
