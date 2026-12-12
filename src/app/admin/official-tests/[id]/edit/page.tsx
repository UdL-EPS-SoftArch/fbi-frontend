import Link from "next/link";
import { notFound } from "next/navigation";
import type { Resource } from "halfred";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError } from "@/api/apiError";
import { readPages } from "@/api/halService";
import { QuestionService } from "@/api/questionApi";
import { TestService } from "@/api/testApi";
import { TestAttemptService } from "@/api/testAttemptApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { loadSubjectChoices } from "../../subjectChoices";
import { detailsOf } from "../../testDetails";
import type { EditorQuestion } from "./editTypes";
import { OfficialTestEditor } from "./officialTestEditor";

function resourceId(resource: Resource) {
    return resource.link("self").href.split("/").at(-1)!;
}

async function loadEditor(id: string) {
    const tests = new TestService(serverAuthProvider);
    const test = await tests.getTestById(id);
    if (test.testType !== "OFFICIAL") notFound();

    const questions = new QuestionService(serverAuthProvider);
    const options = new AnswerOptionService(serverAuthProvider);
    const attempts = new TestAttemptService(serverAuthProvider);

    async function loadQuestions() {
        const result: EditorQuestion[] = [];
        for await (const items of readPages(page => questions.getQuestionsByTest(test, { page, size: 50 }))) {
            const batch = await Promise.all(items.map(async question => {
                const questionId = resourceId(question);
                const { items: answers } = await options.getAnswerKey(`/questions/${questionId}`, { size: 50 });
                if (answers.some(answer => typeof answer.isCorrect !== "boolean")) {
                    throw new ApiError({ status: 502 });
                }
                const correct = answers.find(answer => answer.isCorrect);
                return {
                    id: questionId,
                    text: question.questionText,
                    score: question.score,
                    answerId: correct ? resourceId(correct) : "",
                    options: answers.map(answer => ({ id: resourceId(answer), text: answer.optionText })),
                };
            }));
            result.push(...batch);
        }
        return result;
    }

    const [editorQuestions, attemptCount, subject] = await Promise.all([
        loadQuestions(),
        attempts.countSubmittedRegularAttempts(`/tests/${id}`),
        tests.getTestSubject(test),
    ]);

    return {
        details: detailsOf(test, subject.uri ?? subject.link("self").href),
        subjectChoices: await loadSubjectChoices(subject),
        questions: editorQuestions,
        attemptCount,
        subjectId: resourceId(subject),
    };
}

export default async function EditOfficialTestPage({ params }: { params: Promise<{ id: string }> }) {
    await requireAdmin();
    const { id } = await params;
    if (!/^\d+$/.test(id)) notFound();
    const result = await loadOnServer(`/admin/official-tests/${id}/edit`, () => loadEditor(id));
    if (!result.ok) return result.fallback;
    const { subjectId, ...editor } = result.data;
    return (
        <div className="grid gap-6">
            <Link href={`/admin/official-tests?subject=${subjectId}`} className="justify-self-start underline">
                Back to official tests
            </Link>
            <OfficialTestEditor key={id} id={id} {...editor}/>
        </div>
    );
}
