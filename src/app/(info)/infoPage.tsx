import type { ReactNode } from "react";
import Link from "next/link";

/** Shared look of the information pages (FE-COM-09): a readable column that also fits a phone. */
export function InfoPage({ title, intro, lastUpdated, children }: {
    title: string;
    intro: string;
    /** `YYYY-MM-DD`; change it whenever the text of the page changes. */
    lastUpdated?: string;
    children: ReactNode;
}) {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-10 sm:px-6">
            <header className="flex flex-col gap-3">
                <h1>{title}</h1>
                <p className="text-text-2">{intro}</p>
            </header>
            {children}
            {lastUpdated && (
                <p className="text-text-2">
                    Last updated: <time dateTime={lastUpdated}>{formatDate(lastUpdated)}</time>
                </p>
            )}
        </main>
    );
}

export function InfoSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
            <h2 id={id}>{title}</h2>
            {children}
        </section>
    );
}

export function InfoList({ children }: { children: ReactNode }) {
    return <ul className="list-disc space-y-1 pl-6">{children}</ul>;
}

export function InfoLink({ href, children }: { href: string; children: ReactNode }) {
    return <Link href={href} className="text-cyan-arcade underline underline-offset-4">{children}</Link>;
}

function formatDate(date: string): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    });
}

/** Highlights with colour: the body font has no bold weight, and the browser's imitation is blurry. */
export function InfoTerm({ children }: { children: ReactNode }) {
    return <strong className="font-normal text-yellow-arcade">{children}</strong>;
}
