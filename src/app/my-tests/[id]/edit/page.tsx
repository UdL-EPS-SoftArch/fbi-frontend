import Link from "next/link";
import { notFound } from "next/navigation";
import { readPages } from "@/api/halService";
import { QuestionService } from "@/api/questionApi";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { loadEditorQuestion } from "@/lib/loadEditorQuestion";
import { SubjectService } from "@/api/subjectApi";
import { TestService } from "@/api/testApi";
import { buttonVariants } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { CustomQuestionList } from "./QuestionList";
import { CustomTestEditor } from "./customTestEditor";

export default async function EditCustomTestPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!/^\d+$/.test(id)) notFound();
    const path = `/my-tests/${id}/edit`;

    const result = await loadOnServer(path, async () => {
        await requireUser(path);
        const tests = new TestService(serverAuthProvider);
        const test = await tests.getTestById(id);
        if (test.testType !== "CUSTOM") notFound();
        const { submittedAttemptCount } = await tests.getCustomTestEdit(test);

        const subject = await tests.getTestSubject(test);
        const subjectUri = subject.uri ?? subject.link("self").href;
        const subjects = new SubjectService(serverAuthProvider);
        const choices = [];
        for await (const page of readPages(page => subjects.getSubjects({ page, size: 100, sort: ["name,asc"] }))) {
            for (const item of page) {
                const uri = item.uri ?? item.link("self").href;
                if (item.active !== false || uri === subjectUri) {
                    choices.push({ uri, name: item.name, archived: item.active === false });
                }
            }
        }
        if (!choices.some(choice => choice.uri === subjectUri)) {
            choices.push({ uri: subjectUri, name: subject.name, archived: subject.active === false });
        }

        const questionService = new QuestionService(serverAuthProvider);
        const optionService = new AnswerOptionService(serverAuthProvider);
        const questions = [];
        for await (const items of readPages(page => questionService.getQuestionsByTest(test, { page, size: 50, sort: ["id,asc"] }))) {
            questions.push(...await Promise.all(items.map(question => loadEditorQuestion(question, optionService))));
        }

        return {
            questions,
            isDraft: test.status === "DRAFT",
            details: { title: test.title, description: test.description ?? "", subject: subjectUri },
            subjectChoices: choices,
            submittedAttemptCount,
        };
    });
    if (!result.ok) return result.fallback;

    const { questions, isDraft, ...editor } = result.data;
    return (
        <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10 sm:px-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 id="custom-test-editor">Edit custom test</h1>
                <Link href={`/my-tests/${id}/preview`} className={buttonVariants({ variant: "outline" })}>Preview</Link>
            </header>
            {isDraft ? (
                <CustomTestEditor key={id} id={id} draftQuestions={questions} {...editor}/>
            ) : (
                <CustomQuestionList key={id} testId={id} initialQuestions={questions}>
                    <CustomTestEditor id={id} {...editor}/>
                </CustomQuestionList>
            )}
        </main>
    );
}
