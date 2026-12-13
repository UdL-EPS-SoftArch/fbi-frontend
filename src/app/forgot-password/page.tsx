"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, type SubmitHandler } from "react-hook-form";
import { toApiError, type ApiError } from "@/api/apiError";
import { PasswordResetService } from "@/api/passwordResetApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type FormValues = { email: string };

export default function ForgotPasswordPage() {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>();
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [sent, setSent] = useState(false);
    const secondsLeft = useRetryCountdown(apiError);

    const onSubmit: SubmitHandler<FormValues> = async ({ email }) => {
        setApiError(null);
        try {
            await new PasswordResetService().requestLink(email.trim());
            setSent(true);
        } catch (error) {
            setApiError(toApiError(error));
        }
    };

    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Forgot password</h1>
            <Card>
                <CardContent>
                    {sent ? (
                        <div role="status" className="grid gap-2">
                            <p>If an account uses that email address, we have sent it a link to set a new password.</p>
                            <p className="text-muted-foreground">The link works for one hour.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
                            <FormError error={apiError} onRetry={handleSubmit(onSubmit)}/>
                            <div>
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    {...register("email", {
                                        required: "Email is required",
                                        pattern: { value: /^\s*[^\s@]+@[^\s@]+\s*$/, message: "Enter a valid email address" },
                                    })}
                                />
                                {errors.email && (
                                    <p className="text-sm text-danger-text mt-1">{errors.email.message}</p>
                                )}
                            </div>
                            <Button type="submit" disabled={isSubmitting || secondsLeft > 0}>
                                {isSubmitting ? "Sending…" : "Send reset link"}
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
