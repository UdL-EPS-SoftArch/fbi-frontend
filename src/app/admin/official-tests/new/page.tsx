import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { loadSubjectChoices } from "../subjectChoices";
import { NewOfficialTestForm } from "./newOfficialTestForm";

export const metadata: Metadata = { title: "New official test" };

type Props = { searchParams: Promise<{ subject?: string | string[] }> };

export default async function NewOfficialTestPage({ searchParams }: Props) {
    await requireAdmin();
    const { subject } = await searchParams;
    const result = await loadOnServer("/admin/official-tests/new", () => loadSubjectChoices());
    if (!result.ok) return result.fallback;
    const choices = result.data;

    // `?subject=<id>` comes from a subject's list of official tests; ignored unless it is offered.
    const preselected = typeof subject === "string" && /^\d+$/.test(subject)
        ? choices.find(choice => choice.uri.endsWith(`/subjects/${subject}`))?.uri ?? ""
        : "";
    const back = preselected ? `/admin/official-tests?subject=${subject}` : "/admin/official-tests";

    return (
        <div className="grid gap-6">
            <Link href={back} className="justify-self-start underline">Back to official tests</Link>
            <header className="grid gap-2">
                <h1 id="new-official-test">New official test</h1>
                <p className="text-text-2">The test is created as a draft and opens in the editor.</p>
            </header>
            <NewOfficialTestForm subjectChoices={choices} subject={preselected}/>
        </div>
    );
}
