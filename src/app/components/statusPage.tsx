import type { ReactNode } from "react";

/** Layout shared by the not-found, forbidden and error pages. */
export function StatusPage({ title, message, children }: Readonly<{
    title: string;
    message: string;
    children?: ReactNode;
}>) {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
            <h1 className="text-2xl font-semibold">{title}</h1>
            <p className="text-muted-foreground">{message}</p>
            {children}
        </main>
    );
}
