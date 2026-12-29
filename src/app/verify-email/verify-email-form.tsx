"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toApiError, type ApiError } from "@/api/apiError";
import { verifyEmail } from "@/api/userApi";
import { LoadingSkeleton } from "@/components/common/loadingSkeleton";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { loginPath } from "@/lib/returnTo";

/** `checking` the link on opening; then it is `verified`, `expired` (410), `missing` or `failed` (network, 5xx, 429). */
type Step = "checking" | "verified" | "expired" | "missing" | "failed";

export function VerifyEmailForm({ token, returnTo }: { token?: string; returnTo: string | null }) {
    const [step, setStep] = useState<Step>(token ? "checking" : "missing");
    const [error, setError] = useState<ApiError | null>(null);
    const [attempt, setAttempt] = useState(0);
    // A link works once, so the same attempt must not be sent twice (React runs effects twice in development).
    const sent = useRef<number | null>(null);

    useEffect(() => {
        if (!token || sent.current === attempt) return;
        sent.current = attempt;
        verifyEmail(token)
            .then(() => setStep("verified"))
            .catch((failure) => {
                const apiError = toApiError(failure);
                if (apiError.status === 410) {
                    setStep("expired");
                } else {
                    setError(apiError);
                    setStep("failed");
                }
            });
    }, [token, attempt]);

    function retry() {
        setError(null);
        setStep("checking");
        setAttempt((current) => current + 1);
    }

    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Verify your email</h1>
            <Card>
                <CardContent>
                    {step === "checking" && <LoadingSkeleton label="Verifying your email…"/>}
                    {step === "verified" && (
                        <div className="grid justify-items-start gap-6">
                            <p role="status">Email verified</p>
                            <Link href={returnTo ? loginPath(returnTo) : "/login"} className={buttonVariants()}>
                                Log in
                            </Link>
                        </div>
                    )}
                    {step === "expired" && (
                        <div className="grid justify-items-start gap-6">
                            <p role="alert">This link has expired</p>
                            <Link href="/verify-email/resend" className={buttonVariants()}>Request a new link</Link>
                        </div>
                    )}
                    {step === "missing" && (
                        <div className="grid justify-items-start gap-6">
                            <p role="alert">Open the verification link from your email to continue.</p>
                            <Link href="/verify-email/resend" className={buttonVariants()}>Request a new link</Link>
                        </div>
                    )}
                    {step === "failed" && <FormError error={error} onRetry={retry}/>}
                </CardContent>
            </Card>
        </main>
    );
}
