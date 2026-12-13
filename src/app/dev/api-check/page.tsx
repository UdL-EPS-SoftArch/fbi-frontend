import { SubjectService } from "@/api/subjectApi";
import { TestService } from "@/api/testApi";
import { serverAuthProvider } from "@/lib/authProvider";

export const dynamic = "force-dynamic";

type Check = { label: string; ok: boolean; detail: string };

async function run(label: string, fn: () => Promise<string>): Promise<Check> {
    try {
        return { label, ok: true, detail: await fn() };
    } catch (err) {
        return { label, ok: false, detail: err instanceof Error ? err.message : String(err) };
    }
}

/** Non-linked diagnostic page used by the E2E suite to exercise the HAL services. */
export default async function ApiCheckPage() {
    const subjects = new SubjectService(serverAuthProvider);
    const tests = new TestService(serverAuthProvider);

    const checks = [
        await run("Subjects service", async () => {
            const { items, page } = await subjects.getSubjects({ size: 5 });
            return `${items.length} items on page ${page.number + 1} of ${page.totalPages}`;
        }),
        await run("Tests service", async () => {
            const { items } = await tests.getTests({ size: 5 });
            return `${items.length} items`;
        }),
        await run("Test subject link", async () => {
            const { items } = await tests.getTests({ size: 1 });
            if (items.length === 0) return "no tests to follow";
            const subject = await tests.getTestSubject(items[0]);
            return `subject ${subject.name}`;
        }),
    ];

    return (
        <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
            <h1 className="text-2xl font-semibold">API check</h1>
            <ul className="mt-4 space-y-2">
                {checks.map(({ label, ok, detail }) => (
                    <li key={label} data-testid="api-check">
                        <strong>{label}:</strong> {ok ? "OK" : "FAILED"} <span className="text-sm text-muted-foreground">({detail})</span>
                    </li>
                ))}
            </ul>
        </main>
    );
}
