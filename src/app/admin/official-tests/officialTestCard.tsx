"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { toApiError, type PublicationRequirement } from "@/api/apiError";
import { PublicationChecklist } from "@/components/test-editor/PublicationChecklist";
import { TestService } from "@/api/testApi";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { StatusBadge } from "@/components/common/statusBadge";
import { Button } from "@/components/ui/button";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import type { TestEntity } from "@/types/test";

type Props = Pick<TestEntity, "title" | "status"> & { id: string };

export function OfficialTestCard({ id, title, status: initialStatus }: Props) {
    const headingId = useId();
    const redirectForError = useApiErrorRedirect();
    const running = useRef(false);
    const [status, setStatus] = useState(initialStatus);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();
    const [requirements, setRequirements] = useState<PublicationRequirement[]>([]);

    async function publish(confirmed: boolean) {
        if (running.current || status !== "DRAFT") return;
        running.current = true;
        setPending(true);
        setError(undefined);
        setRequirements([]);
        try {
            const tests = new TestService(clientAuthProvider());
            if (!confirmed) {
                // The administration list uses a summary projection. Read the current review from the item.
                const current = await tests.getTestById(id);
                if (current.status !== "DRAFT") {
                    setStatus(current.status);
                    return;
                }
                if (!current.validatedAt) {
                    setConfirmOpen(true);
                    return;
                }
            }
            const published = await tests.publishOfficialTest(id, confirmed);
            setStatus(published.status);
            setRequirements((await tests.getPublicationCheck(id)).requirements);
        } catch (failure) {
            const apiError = toApiError(failure);
            if (redirectForError(apiError)) return;
            const rules = apiError.publicationRequirements ?? [];
            if (rules.length > 0) setRequirements(rules);
            else setError(apiError.userMessage);
        } finally {
            running.current = false;
            setPending(false);
        }
    }

    return (
        <article className="grid gap-4 border-4 border-edge bg-card p-4" aria-labelledby={headingId}>
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="min-w-0 break-words" id={headingId}>{title}</h3>
                <span role="status"><StatusBadge status={status}/></span>
            </div>
            <Button asChild size="sm" variant="outline" className="justify-self-start">
                <Link href={`/admin/official-tests/${id}/edit`}>Edit</Link>
            </Button>
            {status === "DRAFT" && (
                <>
                    <Button
                        type="button"
                        className="justify-self-start"
                        aria-disabled={pending}
                        onClick={() => void publish(false)}
                    >
                        {pending ? "Publishing…" : "Publish"}
                    </Button>
                    <ConfirmDialog
                        open={confirmOpen}
                        onOpenChange={open => {
                            if (!running.current) setConfirmOpen(open);
                        }}
                        title="Publish an unreviewed test?"
                        itemName={title}
                        impact="This test has no recorded review. If it meets the publication requirements, it will become publicly available."
                        confirmLabel="Publish"
                        pendingLabel="Publishing…"
                        onConfirm={() => publish(true)}
                    />
                </>
            )}
            {requirements.length > 0 && (
                <PublicationChecklist requirements={requirements} editorPath={`/admin/official-tests/${id}/edit`} fieldPrefix="official-"/>
            )}
            {error && <p role="alert" className="break-words text-danger-text">{error}</p>}
        </article>
    );
}
