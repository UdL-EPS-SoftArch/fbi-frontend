"use client";

import React, { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { toApiError, type ApiError } from "@/api/apiError";
import {UsersService} from "@/api/userApi";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import {clientAuthProvider} from "@/lib/authProvider";
import { useRetryCountdown } from "@/lib/useRetryCountdown";
import { User } from "@/types/user";

type FormValues = {
    username: string;
    email: string;
    password: string;
};

const FIELDS = ["username", "email", "password"] as const;

export default function RegistrationPage() {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>();
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const secondsLeft = useRetryCountdown(apiError);

    const router = useRouter();

    const onSubmit: SubmitHandler<FormValues> = async (data) => {
        setApiError(null);
        try {
            await new UsersService(clientAuthProvider()).createUser(data as User);
            router.push("/login");
        } catch (err) {
            const failure = toApiError(err);
            setApiError(failure);
            applyFieldErrors(failure, setError, FIELDS);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-6 sm:px-16 bg-white dark:bg-black sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>Register</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
                                <FormError error={apiError} shownFields={FIELDS} onRetry={handleSubmit(onSubmit)}/>
                                <div>
                                    <Label htmlFor="username">Name</Label>
                                    <Input
                                        id="username"
                                        {...register("username", { required: "Username is required" })}
                                    />
                                    {errors.username && (
                                        <p className="text-sm text-red-600 mt-1">{errors.username.message}</p>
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
                                        <p className="text-sm text-red-600 mt-1">{errors.email.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        {...register("password", {
                                            required: "Password is required",
                                            minLength: { value: 6, message: "Minimum 8 characters" },
                                            maxLength: { value: 256, message: "Maximum 256 characters" }
                                        })}
                                    />
                                    {errors.password && (
                                        <p className="text-sm text-red-600 mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <Button type="submit" className="mt-2" disabled={isSubmitting || secondsLeft > 0}>
                                    {isSubmitting ? "Registering..." : "Register"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
