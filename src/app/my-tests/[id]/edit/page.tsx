import { notFound } from "next/navigation";
import { readPages } from "@/api/halService";
import { SubjectService } from "@/api/subjectApi";
import { TestService } from "@/api/testApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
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

        return {
            details: { title: test.title, description: test.description ?? "", subject: subjectUri },
            subjectChoices: choices,
            submittedAttemptCount,
        };
    });
    if (!result.ok) return result.fallback;

    return (
        <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10 sm:px-6">
            <h1 id="custom-test-editor">Edit custom test</h1>
            <CustomTestEditor key={id} id={id} {...result.data}/>
        </main>
    );
}
