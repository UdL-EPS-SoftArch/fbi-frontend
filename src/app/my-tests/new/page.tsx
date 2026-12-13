import type { Metadata } from "next";
import { readPages } from "@/api/halService";
import { SubjectService } from "@/api/subjectApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireUser } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { NewCustomTestForm } from "./newCustomTestForm";

export const metadata: Metadata = { title: "New custom test" };

const path = "/my-tests/new";

export default async function NewCustomTestPage() {
    const result = await loadOnServer(path, async () => {
        await requireUser(path);
        const subjects = new SubjectService(serverAuthProvider);
        const choices = [];
        for await (const page of readPages(page => subjects.getSubjects({ page, size: 100, sort: ["name,asc"] }))) {
            for (const subject of page) {
                if (subject.active === true) {
                    choices.push({ name: subject.name, uri: subject.uri ?? subject.link("self").href });
                }
            }
        }
        return choices;
    });
    if (!result.ok) return result.fallback;

    return (
        <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10 sm:px-6">
            <header className="grid gap-3">
                <h1 id="new-custom-test">New custom test</h1>
                <p className="text-text-2">Create a private draft to open it in the editor.</p>
            </header>
            <NewCustomTestForm subjects={result.data}/>
        </main>
    );
}
