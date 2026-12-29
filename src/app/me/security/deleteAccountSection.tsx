"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteAccount } from "@/api/userApi";
import { useAuth } from "@/app/components/authentication";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { Button } from "@/components/ui/button";
import { clientAuthProvider } from "@/lib/authProvider";
import { clearCredentials } from "@/lib/credentials";

/** "Delete account" with password confirmation (FE-EST-48). */
export function DeleteAccountSection({ username }: { username: string }) {
    const router = useRouter();
    const { setUser } = useAuth();
    const [open, setOpen] = useState(false);

    async function confirm(password: string) {
        await deleteAccount(password, clientAuthProvider());
        // The account is gone: its credentials must not stay in this browser.
        clearCredentials();
        setUser(null);
        toast("Your account has been deleted");
        router.replace("/");
        router.refresh();
    }

    return (
        <section aria-labelledby="delete-account" className="grid gap-4">
            <h2 id="delete-account">Delete account</h2>
            <p className="text-muted-foreground">
                Erase your account and personal data. This cannot be undone.
            </p>
            <Button type="button" variant="destructive" className="w-fit" onClick={() => setOpen(true)}>
                Delete account
            </Button>
            <ConfirmDialog
                open={open}
                onOpenChange={setOpen}
                title="Delete your account?"
                itemName={username}
                impact="Your personal data (name, email, bio, avatar, badges and notifications) will be deleted and you will be logged out. Tests you created that have attempts or reports are kept as private tests, and your results stay in the history of the platform. Type your password to confirm."
                confirmLabel="Delete my account"
                pendingLabel="Deleting…"
                destructive
                requirePassword
                onConfirm={confirm}
            />
        </section>
    );
}
