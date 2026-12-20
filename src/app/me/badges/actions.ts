"use server";

import { unstable_rethrow } from "next/navigation";
import { ApiError, toApiError } from "@/api/apiError";
import { UserBadgeService } from "@/api/userBadgeApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";

export type VisibilityResult = { ok: true } | { ok: false; message: string };

/** Shows or hides one earned badge on the owner's public profile (FE-EST-41). */
export async function setBadgeVisibility(userBadgeId: string, visible: boolean): Promise<VisibilityResult> {
    await requireUser("/me/badges");
    try {
        // The id goes into a backend URL.
        if (!/^\d+$/.test(userBadgeId)) throw new ApiError({ status: 400 });
        await new UserBadgeService(serverAuthProvider).setUserBadgeVisibility(userBadgeId, visible);
        return { ok: true };
    } catch (error) {
        unstable_rethrow(error);
        const apiError = toApiError(error);
        // The badge was removed meanwhile: there is nothing left to show or hide.
        if (apiError.status === 404) return { ok: false, message: "This badge is no longer yours. Reload the page." };
        return { ok: false, message: apiError.userMessage };
    }
}
