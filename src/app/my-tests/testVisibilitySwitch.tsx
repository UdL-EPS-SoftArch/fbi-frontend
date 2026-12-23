"use client";

import { useId, useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { setTestVisibility } from "./actions";

type Props = { testId: string; isPublic: boolean };

export function TestVisibilitySwitch({ testId, isPublic }: Props) {
    const descriptionId = useId();
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function toggle() {
        setError(null);
        startTransition(async () => {
            const result = await setTestVisibility(testId, !isPublic)
                .catch(() => ({ ok: false as const, message: "Something went wrong. Please try again." }));
            if (!result.ok) setError(result.message);
        });
    }

    return (
        <div className="flex flex-col gap-2 border-t border-edge pt-4">
            <div className="flex flex-wrap items-center gap-3">
                <span className={cn("text-sm", !isPublic && "font-semibold")}>Private</span>
                <button
                    type="button"
                    role="switch"
                    aria-label="Test visibility"
                    aria-checked={isPublic}
                    aria-describedby={descriptionId}
                    disabled={pending}
                    onClick={toggle}
                    className={cn(
                        "relative inline-flex h-7 w-12 shrink-0 items-center border-2 border-edge transition-colors",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-arcade disabled:opacity-60",
                        isPublic ? "bg-green-arcade" : "bg-edge",
                    )}
                >
                    <span
                        aria-hidden="true"
                        className={cn("size-5 transition-transform", isPublic ? "translate-x-5 bg-ink-dark" : "translate-x-0.5 bg-text-2")}
                    />
                </button>
                <span className={cn("text-sm", isPublic && "font-semibold")}>Public</span>
            </div>
            <p id={descriptionId} className="text-sm text-text-2">
                Private: only signed-in users with the direct link can open and take it. Hidden from public listings.
            </p>
            {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
        </div>
    );
}
