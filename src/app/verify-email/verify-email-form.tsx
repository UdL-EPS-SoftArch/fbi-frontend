"use client";

import { useState } from "react";
import Link from "next/link";
import { toApiError, type ApiError } from "@/api/apiError";
import { verifyEmail } from "@/api/userApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";

export function VerifyEmailForm({ token }: { token?: string }) {
    const [verified, setVerified] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<ApiError | null>(null);

    async function confirm() {
        if (!token || submitting) return;

        setError(null);
        setSubmitting(true);
        try {
            await verifyEmail(token);
            setVerified(true);
        } catch (failure) {
            setError(toApiError(failure));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="mx-auto max-w-md px-4 py-16">
            <Card>
                <CardHeader>
                    <CardTitle>Verify your email</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {verified && <p role="status">Your email is verified. You can now log in.</p>}
                    {!token && <p role="alert">Open the verification link from your email to continue.</p>}
                    <FormError error={error} />
                    {token && !verified && (
                        <Button type="button" onClick={confirm} disabled={submitting}>
                            {submitting ? "Verifying..." : "Verify email"}
                        </Button>
                    )}
                    <Link href="/login" className="block underline">Go to login</Link>
                </CardContent>
            </Card>
        </main>
    );
}
