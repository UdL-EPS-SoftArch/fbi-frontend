import Link from "next/link";
import { notFound } from "next/navigation";
import { toApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { StatusBadge } from "@/components/common/statusBadge";
import { Button } from "@/components/ui/button";
import { serverAuthProvider } from "@/lib/authProvider";
import { loadOnServer } from "@/lib/loadOnServer";

export default async function TestDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!/^\d+$/.test(id)) notFound();

    const result = await loadOnServer(`/tests/${id}`, async () => {
        const tests = new TestService(serverAuthProvider);
        const [test, subject] = await Promise.all([tests.getTestById(id), tests.getTestDetailSubject(id)]);
        let editable = false;

        if (test.testType === "CUSTOM" && test.status !== "WITHDRAWN" && await serverAuthProvider.getAuth()) {
            try {
                await tests.getCustomTestEdit(test);
                editable = true;
            } catch (error) {
                if (toApiError(error).status !== 403) throw error;
            }
        }

        return { test, subject, editable };
    });
    if (!result.ok) return result.fallback;
    const { test, subject, editable } = result.data;
    const subjectPath = subject._links?.self?.href.match(/\/subjects\/\d+$/)?.[0];

    return (
        <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10 sm:px-6">
            <Link href={subjectPath ?? "/subjects"} className="w-fit text-cyan-arcade underline underline-offset-4">
                {subjectPath ? "← Back to subject" : "← All subjects"}
            </Link>
            <header className="grid gap-3">
                <div><StatusBadge status={test.status}/></div>
                <h1 className="[overflow-wrap:anywhere]">{test.title}</h1>
            </header>
            <dl className="grid gap-4">
                <div>
                    <dt className="font-semibold">Subject</dt>
                    <dd className="text-text-2 [overflow-wrap:anywhere]">{subject.name}</dd>
                </div>
                {test.description && (
                    <div>
                        <dt className="font-semibold">Description</dt>
                        <dd className="whitespace-pre-wrap text-text-2 [overflow-wrap:anywhere]">{test.description}</dd>
                    </div>
                )}
            </dl>
            {(editable || test.status === "PUBLISHED") && (
                <div className="flex flex-wrap gap-3">
                    {editable && <Button asChild><Link href={`/my-tests/${id}/edit`}>Edit</Link></Button>}
                    {test.status === "PUBLISHED" && (
                        <Button asChild variant={editable ? "outline" : "default"}>
                            <Link href={`/tests/${id}/take`}>Take test</Link>
                        </Button>
                    )}
                </div>
            )}
        </main>
    );
}
