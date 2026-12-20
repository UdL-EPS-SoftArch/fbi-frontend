"use server";

import { unstable_rethrow } from "next/navigation";
import { toApiError } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { serverAuthProvider } from "@/lib/authProvider";

export async function getQuestionEditVersion(id: string, displayedStatement: string, savedScore?: number) {
    if (!/^\d+$/.test(id)) return { ok: false as const, status: 400 };
    try {
        const { item, etag } = await new QuestionService(serverAuthProvider).getVersionedItem(id);
        if (item.questionText !== displayedStatement || (savedScore !== undefined && item.score !== savedScore)) {
            return { ok: false as const, status: 409 };
        }
        if (!etag) return { ok: false as const, status: 502 };
        return { ok: true as const, etag };
    } catch (failure) {
        unstable_rethrow(failure);
        const error = toApiError(failure);
        return { ok: false as const, status: error.status, message: error.userMessage };
    }
}
