import Link from "next/link";
import { notFound } from "next/navigation";
import type { Resource } from "halfred";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { readPages } from "@/api/halService";
import { QuestionService } from "@/api/questionApi";
import { TestService } from "@/api/testApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { loadEditorQuestion } from "@/lib/loadEditorQuestion";
import { loadOnServer } from "@/lib/loadOnServer";
import { loadSubjectChoices } from "../../subjectChoices";
import { detailsOf } from "../../testDetails";
import type { EditorQuestion } from "./editTypes";
import { OfficialTestEditor } from "./officialTestEditor";

function resourceId(resource: Resource) {
    return resource.link("self").href.split("/").at(-1)!;
}

async function loadEditor(id: string, username: string) {
    const tests = new TestService(serverAuthProvider);
    const test = await tests.getTestById(id);
    if (test.testType !== "OFFICIAL") notFound();

    const questions = new QuestionService(serverAuthProvider);
    const options = new AnswerOptionService(serverAuthProvider);
    const attempts = new TestAttemptService(serverAuthProvider);

    async function loadQuestions() {
        const result: EditorQuestion[] = [];
        for await (const items of readPages(page => questions.getQuestionsByTest(test, { page, size: 50, sort: ["orderIndex,asc", "id,asc"] }))) {
            result.push(...await Promise.all(items.map(question => loadEditorQuestion(question, options))));
        }
        return result;
    }

    const [editorQuestions, attemptCount, subject, author] = await Promise.all([
        loadQuestions(),
        attempts.countSubmittedRegularAttempts(`/tests/${id}`),
        tests.getTestSubject(test),
        test.status === "DRAFT" ? null : tests.getTestAuthor(test),
    ]);

    return {
        details: detailsOf(test, subject.uri ?? subject.link("self").href),
        subjectChoices: await loadSubjectChoices(subject),
        questions: editorQuestions,
        attemptCount,
        subjectId: resourceId(subject),
        isDraft: test.status === "DRAFT",
        validatedBy: test.validatedBy,
        validatedAt: test.validatedAt,
        canPreviewPublishedTest: author?.username === username,
    };
}

export default async function EditOfficialTestPage({ params }: { params: Promise<{ id: string }> }) {
    const admin = await requireAdmin();
    const { id } = await params;
    if (!/^\d+$/.test(id)) notFound();
    const result = await loadOnServer(`/admin/official-tests/${id}/edit`, () => loadEditor(id, admin.username));
    if (!result.ok) return result.fallback;
    const { subjectId, canPreviewPublishedTest, ...editor } = result.data;
    return (
        <div className="grid gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={`/admin/official-tests?subject=${subjectId}`} className="underline">
                    Back to official tests
                </Link>
                {canPreviewPublishedTest && (
                    <Link href={`/my-tests/${id}/preview`} className={buttonVariants({ variant: "outline" })}>Preview</Link>
                )}
            </div>
            <OfficialTestEditor key={id} id={id} {...editor}/>
        </div>
    );
}
