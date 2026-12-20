"use client";

import { useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { setBadgeVisibility } from "./actions";

type Props = { userBadgeId: string; badgeName: string; initiallyVisible: boolean };

/**
 * Shows or hides an earned badge on the public profile (FE-EST-41). The switch moves at once and
 * goes back if the server refuses the change.
 */
export function VisibilitySwitch({ userBadgeId, badgeName, initiallyVisible }: Props) {
    const [visible, setVisible] = useState(initiallyVisible);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function toggle() {
        const next = !visible;
        setVisible(next);
        setError(null);
        startTransition(async () => {
            const result = await setBadgeVisibility(userBadgeId, next)
                .catch(() => ({ ok: false as const, message: "Something went wrong. Please try again." }));
            if (!result.ok) {
                setVisible(!next);
                setError(result.message);
            }
        });
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    role="switch"
                    aria-checked={visible}
                    aria-label={`Show ${badgeName} on my profile`}
                    disabled={pending}
                    onClick={toggle}
                    className={cn(
                        "relative inline-flex h-7 w-12 shrink-0 items-center border-2 border-edge transition-colors",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-arcade disabled:opacity-60",
                        visible ? "bg-green-arcade" : "bg-edge",
                    )}
                >
                    <span
                        aria-hidden="true"
                        className={cn("size-5 transition-transform", visible ? "translate-x-5 bg-ink-dark" : "translate-x-0.5 bg-text-2")}
                    />
                </button>
                <span className="text-sm">{visible ? "Shown on my profile" : "Hidden"}</span>
            </div>
            {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
        </div>
    );
}
