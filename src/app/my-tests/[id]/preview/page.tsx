import { notFound } from "next/navigation";
import { ApiError } from "@/api/apiError";
import { TestPreviewService } from "@/api/testPreviewApi";
import { TestService } from "@/api/testApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { loadTakeTestView } from "@/lib/loadTakeTestView";
import { idOf } from "@/lib/mappers/takeTest";
import { isAdmin } from "@/lib/roles";
import { PreviewTest } from "./previewTest";

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!/^\d+$/.test(id)) notFound();
    const path = `/my-tests/${id}/preview`;
    const result = await loadOnServer(path, async () => {
        const user = await requireUser(path);
        const tests = new TestService(serverAuthProvider);
        const test = await tests.getTestById(id);
        const official = test.testType === "OFFICIAL";
        if (official && !isAdmin(user)) throw new ApiError({ status: 403 });
        // The API lets administrators review official drafts, including another admin's draft.
        if (!official || test.status !== "DRAFT") {
            const author = await tests.getTestAuthor(test);
            if (author.username !== user.username) throw new ApiError({ status: 403 });
        }

        const [view, incomplete] = await Promise.all([
            loadTakeTestView(test),
            test.status === "DRAFT"
                ? new TestPreviewService(serverAuthProvider).getIncompleteQuestionUris(test)
                : [],
        ]);
        return {
            view,
            incomplete: [...new Set(incomplete.map(idOf))],
            isCustomDraft: !official && test.status === "DRAFT",
            editor: official ? `/admin/official-tests/${id}/edit` : `/my-tests/${id}/edit`,
        };
    });
    if (!result.ok) return result.fallback;
    return <PreviewTest id={id} {...result.data}/>;
}
