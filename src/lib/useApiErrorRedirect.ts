"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { deleteCookie } from "cookies-next";
import type { ApiError } from "@/api/apiError";
import { useAuth } from "@/app/components/authentication";
import { loginPath } from "./returnTo";

/**
 * For client pages behind authentication: 401 goes to the login page and 403 to
 * "Not authorized". Returns true when the error was handled by navigating away.
 */
export function useApiErrorRedirect(): (error: ApiError) => boolean {
    const router = useRouter();
    const { setUser } = useAuth();

    return useCallback((error: ApiError) => {
        if (error.status === 401) {
            deleteCookie("MYAPP_AUTH");
            setUser(null);
            router.replace(loginPath(window.location.pathname + window.location.search));
            return true;
        }
        if (error.status === 403) {
            router.replace("/forbidden");
            return true;
        }
        return false;
    }, [router, setUser]);
}
