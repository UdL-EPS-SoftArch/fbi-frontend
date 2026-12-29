"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, type SubmitHandler } from "react-hook-form";
import { toApiError, type ApiError } from "@/api/apiError";
import { requestEmailVerification } from "@/api/userApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type FormValues = { email: string };

export default function ResendVerificationPage() {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>();
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [sent, setSent] = useState(false);
    const secondsLeft = useRetryCountdown(apiError);

    const onSubmit: SubmitHandler<FormValues> = async ({ email }) => {
        setApiError(null);
        try {
            await requestEmailVerification(email.trim());
            setSent(true);
        } catch (error) {
            setApiError(toApiError(error));
        }
    };

    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Resend verification link</h1>
            <Card>
                <CardContent>
                    {sent ? (
                        // The same message whether or not an unverified account uses the address.
                        <p role="status">If that address belongs to an unverified account, we sent it a new link.</p>
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
                            <FormError error={apiError} onRetry={handleSubmit(onSubmit)}/>
                            <p className="text-muted-foreground">
                                Enter the email you registered with and we will send you a new link.
                            </p>
                            <div>
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    aria-invalid={errors.email ? true : undefined}
                                    {...register("email", {
                                        required: "Email is required",
                                        pattern: { value: /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/, message: "Enter a valid email address" },
                                    })}
                                />
                                {errors.email && <p role="alert" className="text-sm text-danger-text mt-1">{errors.email.message}</p>}
                            </div>
                            <Button type="submit" disabled={isSubmitting || secondsLeft > 0}>
                                {isSubmitting ? "Sending…" : "Send new link"}
                            </Button>
                        </form>
                    )}
                    <p className="mt-6">
                        <Link href="/login" className="text-cyan-arcade underline">Back to log in</Link>
                    </p>
                </CardContent>
            </Card>
        </main>
    );
}
