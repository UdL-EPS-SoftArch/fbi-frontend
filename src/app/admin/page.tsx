import { requireAdmin } from "@/lib/guards";

export default async function AdministrationPage() {
    // The role is checked through /identity before anything else on this page is loaded.
    await requireAdmin("/admin");

    return (
        <main className="mx-auto w-full max-w-3xl px-6 py-16 sm:px-16">
            <h1 className="text-2xl font-semibold">Administration</h1>
        </main>
    );
}
