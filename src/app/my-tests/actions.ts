"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ApiError, toApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";

type VisibilityResult = { ok: true } | { ok: false; message: string };

export async function setTestVisibility(testId: string, isPublic: boolean): Promise<VisibilityResult> {
    await requireUser("/my-tests");
    try {
        if (!/^\d+$/.test(testId) || typeof isPublic !== "boolean") throw new ApiError({ status: 400 });
        const tests = new TestService(serverAuthProvider);
        const test = await tests.getTestById(testId);
        if (test.testType !== "CUSTOM" || test.status !== "PUBLISHED") {
            return { ok: false, message: "Visibility can only be changed on published custom tests." };
        }
        await tests.getCustomTestEdit(test);
        await tests.setVisibility(testId, isPublic);
        revalidatePath("/my-tests");
        return { ok: true };
    } catch (error) {
        unstable_rethrow(error);
        return { ok: false, message: toApiError(error).userMessage };
    }
}
