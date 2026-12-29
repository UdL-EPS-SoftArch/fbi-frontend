"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "@/app/components/authentication";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { toApiError, type ApiError } from "@/api/apiError";
import { UsersService } from "@/api/userApi";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import { clientAuthProvider } from "@/lib/authProvider";
import { clearCredentials, storeCredentials } from "@/lib/credentials";
import { LOGIN_UNVERIFIED, loginFailureMessage } from "@/lib/authMessages";
import { ACCOUNT_REQUIRED_MESSAGE, safeReturnTo, sanitizeReturnTo } from "@/lib/returnTo";
import { useRetryCountdown } from "@/lib/useRetryCountdown";
import { ResendVerification } from "./resendVerification";

type FormValues = {
    username: string;
    password: string;
};

const FIELDS = ["username", "password"] as const;

// Shown to a visitor who was sent here by a protected page (a valid returnTo is present).
function AccountNotice() {
    const returnTo = useSearchParams().get("returnTo");
    if (returnTo === null || safeReturnTo(returnTo) === null) return null;
    return (
        <p role="status" className="mb-4 border-4 border-cyan-arcade bg-card p-3 text-sm text-foreground">
            {ACCOUNT_REQUIRED_MESSAGE}
        </p>
    );
}

export default function LoginPage() {
    const router = useRouter();
    const { setUser } = useAuth();
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>();
    const [ apiError, setApiError ] = useState<ApiError | null>(null);
    const [ unverified, setUnverified ] = useState<string | null>(null);
    const secondsLeft = useRetryCountdown(apiError);
    const failureMessage = apiError && loginFailureMessage(apiError);

    // The backend also knows the page saved at registration; its answer wins over the plain fallback.
    async function destinationAfterLogin(returnTo: string | null): Promise<string> {
        // An unsafe (external) returnTo is ignored in favour of the home page.
        const requested = returnTo === null ? null : safeReturnTo(returnTo) === null ? "/" : returnTo;
        try {
            const destination = await new UsersService(clientAuthProvider()).getSessionDestination(requested);
            if (destination.notice) toast(destination.notice);
            return sanitizeReturnTo(destination.redirectTo);
        } catch {
            // Without the backend's answer, the page that was asked for (if it is safe) still works.
            return sanitizeReturnTo(returnTo);
        }
    }

    async function login(username: string, password: string) {
        const authorization = `Basic ${btoa(`${username}:${password}`)}`;
        storeCredentials(authorization);
        const service = new UsersService(clientAuthProvider());
        return await service.getCurrentUser();
    }

    const onSubmit: SubmitHandler<FormValues> = async (data) => {
        setApiError(null);
        setUnverified(null);
        try {
            const user = await login(data.username, data.password);
            const returnTo = new URLSearchParams(window.location.search).get("returnTo");
            const destination = await destinationAfterLogin(returnTo);
            // The session is shown (and the page changes) only once the destination is known: showing
            // it earlier lets the user click elsewhere just before this redirect overrides it.
            setUser(user);
            router.push(destination);
        } catch (err) {
            clearCredentials();
            const failure = toApiError(err);
            setApiError(failure);
            if (failure.code === LOGIN_UNVERIFIED) setUnverified(data.username);
            applyFieldErrors(failure, setError, FIELDS);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center font-sans">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-6 sm:px-16 sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>login</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Suspense fallback={null}>
                                <AccountNotice/>
                            </Suspense>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
                                {failureMessage ? (
                                    <p role="alert" className="border-4 border-primary bg-card p-3 text-left text-sm text-danger-text">
                                        {failureMessage}
                                    </p>
                                ) : (
                                    <FormError error={apiError} shownFields={FIELDS} onRetry={handleSubmit(onSubmit)}/>
                                )}
                                <div>
                                    <Label htmlFor="username">Username or email</Label>
                                    <Input
                                        id="username"
                                        autoComplete="username"
                                        {...register("username", { required: "Username is required" })}
                                    />
                                    {errors.username && (
                                        <p className="text-sm text-danger-text mt-1">{errors.username.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        autoComplete="current-password"
                                        {...register("password", {
                                            required: "Password is required"
                                        })}
                                    />
                                    {errors.password && (
                                        <p className="text-sm text-danger-text mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <Link href="/forgot-password" className="justify-self-start text-cyan-arcade underline">
                                    Forgot your password?
                                </Link>

                                <Button type="submit" className="mt-2" disabled={isSubmitting || secondsLeft > 0}>
                                    {isSubmitting ? "logging in..." : "login"}
                                </Button>
                            </form>
                            {unverified !== null && (
                                <div className="mt-6">
                                    <ResendVerification key={unverified} identifier={unverified}/>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
