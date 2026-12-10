import { notFound } from "next/navigation";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { QuestionService } from "@/api/questionApi";
import { TestService } from "@/api/testApi";
import { StatusPage } from "@/app/components/statusPage";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { toTakeTestView, type TakeTestView } from "@/lib/mappers/takeTest";
import { TakeTest } from "./takeTest";

/** Returns only the view model: the HAL resources stay on the server. */
async function loadTakeTest(id: string): Promise<TakeTestView | null> {
    const test = await new TestService(serverAuthProvider).getTestById(id);
    if (test.status !== "PUBLISHED") return null;

    const { items: questions } = await new QuestionService(serverAuthProvider).getQuestionsByTest(test, { size: 200 });
    const options = new AnswerOptionService(serverAuthProvider);
    const entries = await Promise.all(questions.map(async (question) => ({
        question,
        options: (await options.getAnswerOptionsByQuestion(question, { size: 50 })).items,
    })));
    return toTakeTestView(test, entries);
}

/**
 * Minimal, read-only version of the take page. Creating the attempt and saving the answers
 * belong to FE-EST-01.
 */
export default async function TakeTestPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // The id goes into a backend URL.
    if (!/^\d+$/.test(id)) notFound();

    const path = `/tests/${id}/take`;
    await requireUser(path);
    const result = await loadOnServer(path, () => loadTakeTest(id));
    if (!result.ok) return result.fallback;
    if (!result.data) {
        return <StatusPage title="Test not available" message="This test cannot be taken right now."/>;
    }
    return <TakeTest test={result.data}/>;
}
