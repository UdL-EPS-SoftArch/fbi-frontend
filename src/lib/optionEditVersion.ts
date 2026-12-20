"use server";

import { unstable_rethrow } from "next/navigation";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { toApiError } from "@/api/apiError";
import { serverAuthProvider } from "@/lib/authProvider";

export async function getOptionEditVersion(id: string, displayedText: string) {
    if (!/^\d+$/.test(id)) return { ok: false as const, status: 400 };
    try {
        const { item, etag } = await new AnswerOptionService(serverAuthProvider).getVersionedItem(id);
        if (item.optionText !== displayedText) return { ok: false as const, status: 409 };
        if (!etag) return { ok: false as const, status: 502 };
        return { ok: true as const, etag };
    } catch (failure) {
        unstable_rethrow(failure);
        const error = toApiError(failure);
        return { ok: false as const, status: error.status, message: error.userMessage };
    }
}
