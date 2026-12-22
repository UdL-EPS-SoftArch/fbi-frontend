"use client";

import React, { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { toApiError, type ApiError } from "@/api/apiError";
import { registerUser, type Registration } from "@/api/userApi";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import { safeReturnTo } from "@/lib/returnTo";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

const FIELDS = ["username", "email", "password", "acceptTerms"] as const;

export default function RegistrationPage() {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<Registration>({ defaultValues: { acceptTerms: false } });
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const secondsLeft = useRetryCountdown(apiError);

    const [registered, setRegistered] = useState(false);

    const onSubmit: SubmitHandler<Registration> = async (data) => {
        setApiError(null);
        try {
            // The backend keeps the page of this site the visitor came from until the first login.
            const requested = new URLSearchParams(window.location.search).get("returnTo");
            const returnTo = requested === null ? null : safeReturnTo(requested);
            await registerUser(returnTo === null ? data : { ...data, returnTo });
            setRegistered(true);
        } catch (err) {
            const failure = toApiError(err);
            setApiError(failure);
            applyFieldErrors(failure, setError, FIELDS);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center font-sans">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-6 sm:px-16 sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>Register</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {registered ? (
                                <div className="space-y-4">
                                    <p role="status">Check your inbox and open the verification link before logging in.</p>
                                    <Link href="/login" className="underline">Go to login</Link>
                                </div>
                            ) : <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
                                <FormError error={apiError} shownFields={FIELDS} onRetry={handleSubmit(onSubmit)}/>
                                <div>
                                    <Label htmlFor="username">Name</Label>
                                    <Input
                                        id="username"
                                        {...register("username", { required: "Username is required" })}
                                    />
                                    {errors.username && (
                                        <p className="text-sm text-danger-text mt-1">{errors.username.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        {...register("email", {
                                            required: "Email is required",
                                            pattern: {
                                                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                message: "Invalid email address",
                                            },
                                        })}
                                    />
                                    {errors.email && (
                                        <p className="text-sm text-danger-text mt-1">{errors.email.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        {...register("password", {
                                            required: "Password is required",
                                            minLength: { value: 8, message: "Minimum 8 characters" },
                                            maxLength: { value: 256, message: "Maximum 256 characters" }
                                        })}
                                    />
                                    {errors.password && (
                                        <p className="text-sm text-danger-text mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            id="acceptTerms"
                                            type="checkbox"
                                            {...register("acceptTerms", {
                                                required: "Accept the Terms of Use and Privacy Policy to register",
                                            })}
                                        />
                                        <Label htmlFor="acceptTerms">I accept the Terms of Use and Privacy Policy</Label>
                                    </div>
                                    {errors.acceptTerms && (
                                        <p className="text-sm text-danger-text mt-1" role="alert">
                                            {errors.acceptTerms.message}
                                        </p>
                                    )}
                                </div>

                                <Button type="submit" className="mt-2" disabled={isSubmitting || secondsLeft > 0}>
                                    {isSubmitting ? "Registering..." : "Register"}
                                </Button>
                            </form>}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
