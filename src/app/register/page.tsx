"use client";

import { useState } from "react";
import Link from "next/link";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { ApiError, toApiError } from "@/api/apiError";
import { registerUser } from "@/api/userApi";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/returnTo";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import { checkPassword } from "@/lib/passwordPolicy";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type FormValues = {
    username: string;
    email: string;
    password: string;
    confirmation: string;
    acceptTerms: boolean;
};

const FIELDS = ["username", "email", "password", "acceptTerms"] as const;

const fieldError = "text-sm text-danger-text mt-1";

export default function RegistrationPage() {
    const {
        register,
        control,
        handleSubmit,
        getValues,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({ defaultValues: { acceptTerms: false } });
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [taken, setTaken] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
    const secondsLeft = useRetryCountdown(apiError);

    const onSubmit: SubmitHandler<FormValues> = async (data) => {
        setApiError(null);
        setTaken(false);
        const email = data.email.trim();
        try {
            // Field by field on purpose: the request never carries anything else
            // (no role or authorities: the backend always creates a student).
            // The backend keeps the page of this site the visitor came from until the first login.
            const requested = new URLSearchParams(window.location.search).get("returnTo");
            const returnTo = requested === null ? null : safeReturnTo(requested);
            await registerUser({
                username: data.username.trim(), email, password: data.password, acceptTerms: true,
                ...(returnTo === null ? {} : { returnTo }),
            });
            setRegisteredEmail(email);
        } catch (err) {
            const failure = toApiError(err);
            if (failure.status === 409) {
                // A deployed backend may return a 409 without a field or a reason.
                if (failure.fieldErrors.username || failure.fieldErrors.email) {
                    applyFieldErrors(failure, setError, FIELDS);
                } else if (/public name/i.test(failure.message)) {
                    setError("username", { type: "server", message: failure.message }, { shouldFocus: true });
                } else if (/email cannot be used/i.test(failure.message)) {
                    setError("email", { type: "server", message: failure.message }, { shouldFocus: true });
                } else {
                    setApiError(new ApiError({ status: 409, message: "This username or email is already in use." }));
                }
                setTaken(true);
                return;
            }
            setApiError(failure);
            applyFieldErrors(failure, setError, FIELDS);
        }
    };

    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Create account</h1>
            <Card>
                <CardContent>
                    {registeredEmail !== null ? (
                        <div className="grid justify-items-start gap-6">
                            <div role="status" className="grid gap-2">
                                <p>Check your email to verify your account</p>
                                <p className="text-muted-foreground">
                                    We sent a link to <strong className="break-all">{registeredEmail}</strong>.
                                    Open it before you log in.
                                </p>
                            </div>
                            <Link href="/login" className={buttonVariants()}>Log in</Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
                            <FormError error={apiError} shownFields={FIELDS} onRetry={handleSubmit(onSubmit)}/>

                            <div>
                                <Label htmlFor="username">Username</Label>
                                <Input
                                    id="username"
                                    autoComplete="username"
                                    aria-describedby="username-hint"
                                    aria-invalid={errors.username ? true : undefined}
                                    {...register("username", { required: "Username is required" })}
                                />
                                <p id="username-hint" className="text-sm text-muted-foreground mt-1">
                                    This is your public name: others see it next to your results.
                                </p>
                                {errors.username && <p role="alert" className={fieldError}>{errors.username.message}</p>}
                            </div>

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
                                {errors.email && <p role="alert" className={fieldError}>{errors.email.message}</p>}
                            </div>

                            <div>
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    autoComplete="new-password"
                                    aria-describedby="password-hint"
                                    aria-invalid={errors.password ? true : undefined}
                                    {...register("password", { validate: checkPassword })}
                                />
                                <p id="password-hint" className="text-sm text-muted-foreground mt-1">
                                    Use at least 8 characters.
                                </p>
                                {errors.password && <p role="alert" className={fieldError}>{errors.password.message}</p>}
                            </div>

                            <div>
                                <Label htmlFor="confirmation">Confirm password</Label>
                                <Input
                                    id="confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    aria-invalid={errors.confirmation ? true : undefined}
                                    {...register("confirmation", {
                                        validate: (value) => value === getValues("password") || "The passwords do not match",
                                    })}
                                />
                                {errors.confirmation && (
                                    <p role="alert" className={fieldError}>{errors.confirmation.message}</p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <Controller
                                    name="acceptTerms"
                                    control={control}
                                    rules={{ validate: (accepted) => accepted || "Accept the Terms of Use and Privacy Policy to register" }}
                                    render={({ field }) => (
                                        <Checkbox
                                            id="acceptTerms"
                                            ref={field.ref}
                                            checked={field.value}
                                            onCheckedChange={(checked) => field.onChange(checked === true)}
                                            onBlur={field.onBlur}
                                            aria-invalid={errors.acceptTerms ? true : undefined}
                                        />
                                    )}
                                />
                                <Label htmlFor="acceptTerms" className="flex-1 flex-wrap">
                                    I accept the{" "}
                                    <Link href="/terms" target="_blank" className="text-cyan-arcade underline">Terms of Use</Link>
                                    {" "}and{" "}
                                    <Link href="/privacy" target="_blank" className="text-cyan-arcade underline">Privacy Policy</Link>
                                </Label>
                                {errors.acceptTerms && (
                                    <p role="alert" className={`${fieldError} basis-full`}>{errors.acceptTerms.message}</p>
                                )}
                            </div>

                            {taken && (
                                <div className="grid gap-2">
                                    <p>Choose another username or email, or access your existing account.</p>
                                    <p className="flex flex-wrap gap-x-4">
                                        <Link href="/login" className="text-cyan-arcade underline">Log in</Link>
                                        <Link href="/forgot-password" className="text-cyan-arcade underline">Recover password</Link>
                                    </p>
                                </div>
                            )}

                            <Button type="submit" className="mt-2" disabled={isSubmitting || secondsLeft > 0}>
                                {isSubmitting ? "Registering..." : "Register"}
                            </Button>
                        </form>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
