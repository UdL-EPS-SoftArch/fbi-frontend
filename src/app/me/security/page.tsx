"use client";

import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { ApiError, toApiError } from "@/api/apiError";
import { PasswordChangeService } from "@/api/passwordChangeApi";
import { UsersService } from "@/api/userApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clientAuthProvider } from "@/lib/authProvider";
import { storeCredentials } from "@/lib/credentials";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { useRetryCountdown } from "@/lib/useRetryCountdown";
import { DeleteAccountSection } from "./deleteAccountSection";

type FormValues = { currentPassword: string; newPassword: string; confirmation: string };

const POLICY = "Use at least 8 characters, different from your current password.";

/** The password policy of the backend: 8 characters or more, and at most 72 bytes (BCrypt). */
function checkPassword(password: string) {
    if (!password.trim()) return "New password is required";
    if (password.length < 8) return "Use at least 8 characters";
    if (new TextEncoder().encode(password).length > 72) return "This password is too long";
    return true;
}

export default function SecurityPage() {
    const {
        register, handleSubmit, getValues, setError, reset, formState: { errors, isSubmitting },
    } = useForm<FormValues>();
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [updated, setUpdated] = useState(false);
    const secondsLeft = useRetryCountdown(apiError);
    const redirectOnApiError = useApiErrorRedirect();

    const onSubmit: SubmitHandler<FormValues> = async ({ currentPassword, newPassword }) => {
        setApiError(null);
        setUpdated(false);
        const auth = clientAuthProvider();
        try {
            // The login name is not kept anywhere else: the backend knows who the credentials belong to.
            const user = await new UsersService(auth).getCurrentUser();
            await new PasswordChangeService(auth).changePassword(currentPassword, newPassword);
            // The old credentials stop working, so the browser keeps the new ones and stays logged in.
            if (user) storeCredentials(`Basic ${btoa(`${user.username}:${newPassword}`)}`);
            reset();
            setUpdated(true);
        } catch (error) {
            const failure = toApiError(error);
            if (redirectOnApiError(failure)) return;
            // The new password was already checked here, so the backend refuses the current one.
            if (failure.status === 400) {
                setError("currentPassword", { message: "Current password is incorrect" });
            } else {
                setApiError(failure);
            }
        }
    };

    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Security</h1>
            <Card>
                <CardContent>
                    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
                        {updated && <p role="status">Password updated</p>}
                        <FormError error={apiError}/>
                        <p id="password-policy" className="text-sm text-muted-foreground">{POLICY}</p>
                        <div>
                            <Label htmlFor="currentPassword">Current password</Label>
                            <Input
                                id="currentPassword"
                                type="password"
                                autoComplete="current-password"
                                {...register("currentPassword", { required: "Current password is required" })}
                            />
                            {errors.currentPassword && (
                                <p role="alert" className="text-sm text-danger-text mt-1">{errors.currentPassword.message}</p>
                            )}
                        </div>
                        <div>
                            <Label htmlFor="newPassword">New password</Label>
                            <Input
                                id="newPassword"
                                type="password"
                                autoComplete="new-password"
                                aria-describedby="password-policy"
                                {...register("newPassword", {
                                    validate: (value) => checkPassword(value) === true
                                        ? value !== getValues("currentPassword")
                                            || "The new password must be different from the current one"
                                        : checkPassword(value),
                                })}
                            />
                            {errors.newPassword && (
                                <p role="alert" className="text-sm text-danger-text mt-1">{errors.newPassword.message}</p>
                            )}
                        </div>
                        <div>
                            <Label htmlFor="confirmation">Confirm new password</Label>
                            <Input
                                id="confirmation"
                                type="password"
                                autoComplete="new-password"
                                {...register("confirmation", {
                                    validate: (value) => value === getValues("newPassword") || "The passwords do not match",
                                })}
                            />
                            {errors.confirmation && (
                                <p role="alert" className="text-sm text-danger-text mt-1">{errors.confirmation.message}</p>
                            )}
                        </div>
                        <Button type="submit" disabled={isSubmitting || secondsLeft > 0}>
                            {isSubmitting ? "Saving…" : "Change password"}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <div className="mt-12">
                <DeleteAccountSection/>
            </div>
        </main>
    );
}
