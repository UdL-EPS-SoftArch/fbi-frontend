import type { Metadata } from "next";
import { requireUser } from "@/lib/guards";
import { DeleteAccountSection } from "./deleteAccountSection";

export const metadata: Metadata = { title: "Security" };

/** Security settings of the logged-in user. */
export default async function SecurityPage() {
    const user = await requireUser("/me/security");

    return (
        <main className="mx-auto flex w-full max-w-xl flex-col gap-10 px-6 py-16">
            <h1>Security</h1>
            <DeleteAccountSection username={user.username}/>
        </main>
    );
}
