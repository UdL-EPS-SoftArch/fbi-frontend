"use server";

import { notFound, unstable_rethrow } from "next/navigation";
import { toApiError } from "@/api/apiError";
import { TestPreviewService, type PreviewAnswer } from "@/api/testPreviewApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";

export async function gradePreview(id: string, answers: PreviewAnswer[]) {
    if (!/^\d+$/.test(id)) notFound();
    await requireUser(`/my-tests/${id}/preview`);
    try {
        const score = await new TestPreviewService(serverAuthProvider).grade(`/tests/${id}`, answers);
        return { ok: true as const, score };
    } catch (error) {
        unstable_rethrow(error);
        return { ok: false as const, message: toApiError(error).userMessage };
    }
}
