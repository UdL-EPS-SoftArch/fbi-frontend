"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, type SubmitHandler } from "react-hook-form";
import { ApiError, toApiError } from "@/api/apiError";
import { PasswordResetService } from "@/api/passwordResetApi";
import { LoadingSkeleton } from "@/components/common/loadingSkeleton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type FormValues = { password: string; confirmation: string };

/** `checking` the link, then the `form`, and one of the two ends. */
type Step = "checking" | "form" | "expired" | "changed";

const POLICY = "Use at least 8 characters, different from your current password.";

/** The password policy of the backend: 8 characters or more, and at most 72 bytes (BCrypt). */
function checkPassword(password: string) {
    if (!password.trim()) return "Password is required";
    if (password.length < 8) return "Use at least 8 characters";
    if (new TextEncoder().encode(password).length > 72) return "This password is too long";
    return true;
}

function ResetPassword({ token }: { token: string }) {
    const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<FormValues>();
    const [step, setStep] = useState<Step>(token ? "checking" : "expired");
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [attempt, setAttempt] = useState(0);
    const secondsLeft = useRetryCountdown(apiError);

    // An old link says so before the user types a password for nothing.
    useEffect(() => {
        if (!token) return;
        let ignore = false;
        new PasswordResetService().validateToken(token)
            .then(() => {
                if (!ignore) setStep("form");
            })
            .catch((error) => {
                if (ignore) return;
                const failure = toApiError(error);
                if (failure.status === 410) setStep("expired");
                else setApiError(failure);
            });
        return () => {
            ignore = true;
        };
    }, [token, attempt]);

    const onSubmit: SubmitHandler<FormValues> = async ({ password }) => {
        setApiError(null);
        try {
            await new PasswordResetService().changePassword(token, password);
            setStep("changed");
        } catch (error) {
            const failure = toApiError(error);
            if (failure.status === 410) setStep("expired");
            // The backend does not say which rule failed.
            else if (failure.status === 400) setApiError(new ApiError({ status: 400, message: POLICY }));
            else setApiError(failure);
        }
    };

    if (step === "expired") {
        return (
            <div className="grid justify-items-start gap-6">
                <p role="alert">This link has expired</p>
                <Link href="/forgot-password" className={buttonVariants()}>Request a new link</Link>
            </div>
        );
    }

    if (step === "changed") {
        return (
            <div className="grid justify-items-start gap-6">
                <p role="status">Password changed</p>
                <Link href="/login" className={buttonVariants()}>Log in</Link>
            </div>
        );
    }

    if (step === "checking") {
        if (!apiError) return <LoadingSkeleton label="Checking the link…"/>;
        return (
            <FormError
                error={apiError}
                onRetry={() => {
                    setApiError(null);
                    setAttempt((current) => current + 1);
                }}
            />
        );
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
            <FormError error={apiError}/>
            <p id="password-policy" className="text-sm text-muted-foreground">{POLICY}</p>
            <div>
                <Label htmlFor="password">New password</Label>
                <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    aria-describedby="password-policy"
                    {...register("password", { validate: checkPassword })}
                />
                {errors.password && <p className="text-sm text-danger-text mt-1">{errors.password.message}</p>}
            </div>
            <div>
                <Label htmlFor="confirmation">Confirm new password</Label>
                <Input
                    id="confirmation"
                    type="password"
                    autoComplete="new-password"
                    {...register("confirmation", {
                        validate: (value) => value === getValues("password") || "The passwords do not match",
                    })}
                />
                {errors.confirmation && (
                    <p className="text-sm text-danger-text mt-1">{errors.confirmation.message}</p>
                )}
            </div>
            <Button type="submit" disabled={isSubmitting || secondsLeft > 0}>
                {isSubmitting ? "Saving…" : "Change password"}
            </Button>
        </form>
    );
}

// `useSearchParams` needs a Suspense boundary around it in a prerendered page.
function ResetPasswordFromLink() {
    const token = useSearchParams().get("token") ?? "";
    return <ResetPassword key={token} token={token}/>;
}

export default function ResetPasswordPage() {
    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Reset password</h1>
            <Card>
                <CardContent>
                    <Suspense fallback={<LoadingSkeleton label="Checking the link…"/>}>
                        <ResetPasswordFromLink/>
                    </Suspense>
                </CardContent>
            </Card>
        </main>
    );
}
