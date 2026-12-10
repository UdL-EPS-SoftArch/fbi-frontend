"use client";

import React, { useEffect, useState } from "react";
import { notFound, useParams } from "next/navigation";
import { toApiError, type ApiError } from "@/api/apiError";
import { UsersService } from "@/api/userApi";
import { LoadingSkeleton } from "@/components/common/loadingSkeleton";
import { FormError } from "@/components/ui/form-error";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { User } from "@/types/user";

export default function UserDetailPage() {
    const params = useParams();
    const userId = params?.id as string;

    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<ApiError | null>(null);
    const [attempt, setAttempt] = useState(0);
    const redirectOnError = useApiErrorRedirect();

    useEffect(() => {
        async function fetchUser() {
            setLoading(true);
            setError(null);
            try {
                const userService = new UsersService(clientAuthProvider());
                setUser(await userService.getUserById(userId));
            } catch (err) {
                const apiError = toApiError(err);
                // Keep showing the loading placeholder while navigating away.
                if (redirectOnError(apiError)) return;
                setError(apiError);
            }
            setLoading(false);
        }
        fetchUser();
    }, [userId, attempt, redirectOnError]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 font-sans dark:bg-black">
                <LoadingSkeleton label="Loading user…" className="max-w-md"/>
            </div>
        );
    }

    if (error?.status === 404) notFound();

    if (!user || error) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 font-sans dark:bg-black">
                <div className="w-full max-w-md">
                    <FormError error={error} onRetry={() => setAttempt((current) => current + 1)}/>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main
                className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-6 sm:px-16 bg-white dark:bg-black sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <div className="space-y-4 w-full">
                        <h1 className="text-2xl font-semibold">{user.username}</h1>

                        {user.email && (
                            <p className="text-gray-700">
                                <strong>Email:</strong> {user.email}
                            </p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
