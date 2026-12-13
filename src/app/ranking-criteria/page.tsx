import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = { title: "Ranking criteria" };

/** Change it whenever these rules change. */
const LAST_UPDATED = "2026-12-13";

const SUBJECT_EXAMPLE = [
    { test: "Exam 2023", score: 75 },
    { test: "Exam 2024", score: 90 },
    { test: "Exam 2025", score: 80 },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
            <h2 id={id}>{title}</h2>
            {children}
        </section>
    );
}

/**
 * FE-COM-10: the leaderboard rules in plain language. The server does the calculation. Only the first
 * submitted attempt of each official test counts (US-EST-49; decided in UdL-EPS-SoftArch/fbi-API#211).
 */
export default function RankingCriteriaPage() {
    const subjectTotal = SUBJECT_EXAMPLE.reduce((total, row) => total + row.score, 0);
    const lastUpdated = new Date(`${LAST_UPDATED}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    });

    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-3">
                <h1>Ranking criteria</h1>
                <p className="text-text-2">
                    How your scores turn into a leaderboard position. There are two leaderboards: one for each
                    subject and a global one.
                </p>
            </header>

            <Section id="what-counts" title="What counts">
                <p>
                    Only official tests that are currently published count. A submitted attempt by a student
                    counts; if an official test is withdrawn, its scores stop counting until it is published again.
                </p>
                <p>These never count:</p>
                <ul className="list-disc space-y-1 pl-6">
                    <li>Custom tests, made by students.</li>
                    <li>Previews of a test.</li>
                    <li>Validation runs made while reviewing a test.</li>
                    <li>Attempts by administrators.</li>
                    <li>Attempts that were never submitted.</li>
                    <li>Retakes of an official test you have already submitted: they are practice.</li>
                </ul>
            </Section>

            <Section id="how-scores-add-up" title="How scores add up">
                <p>
                    For each official test, only your first submitted attempt counts. You can take a test again
                    to practise, but a retake never changes your leaderboard score.
                </p>
                <p>Your subject total is the sum of your first-attempt scores in that subject&apos;s official tests. For example:</p>
                <div className="px-dim max-w-md bg-surface-1 p-2">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead scope="col">Official test</TableHead>
                                <TableHead scope="col" className="text-right">First-attempt score</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {SUBJECT_EXAMPLE.map(row => (
                                <TableRow key={row.test}>
                                    <TableCell>{row.test}</TableCell>
                                    <TableCell className="text-right font-mono tabular-nums">{row.score}</TableCell>
                                </TableRow>
                            ))}
                            <TableRow>
                                <TableHead scope="row">Subject total</TableHead>
                                <TableCell className="text-right font-mono font-semibold tabular-nums text-yellow-arcade">
                                    {subjectTotal}
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>
                <p className="text-text-2">75 + 90 + 80 = 245.</p>
                <p>
                    The global total is the sum of your subject totals: 245, 180 and 120 in three subjects make 545.
                    Scores are added as they are, without normalising for difficulty or maximum score, so subjects
                    with more official tests can add more to the global total.
                </p>
            </Section>

            <Section id="tie-breakers" title="Tie-breakers">
                <p>A higher total ranks first. When two students have the same total, these decide, in order:</p>
                <ol className="list-decimal space-y-2 pl-6">
                    <li>Fewer counted attempts ranks first: one for each official test you have taken.</li>
                    <li>Less cumulative time spent on those first attempts ranks first.</li>
                    <li>If everything is still equal, the same position is shared.</li>
                </ol>
            </Section>

            <p className="text-text-2">
                Last updated: <time dateTime={LAST_UPDATED}>{lastUpdated}</time>
            </p>
        </main>
    );
}
