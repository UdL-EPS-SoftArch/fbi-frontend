"use client";

import { useId, useRef, useState } from "react";
import { toApiError } from "@/api/apiError";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ConfirmDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    /** The affected item, e.g. the name of the test being deleted. */
    itemName: string;
    /** What will happen to it (and to anything that depends on it). */
    impact: string;
    confirmLabel?: string;
    /** Label of the confirm button while `onConfirm` is running. */
    pendingLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
    /** When true the user has to type `itemName` before the confirm button is enabled. */
    requireTypedName?: boolean;
    /** When true the user has to type their password, which `onConfirm` receives. */
    requirePassword?: boolean;
    /** The dialog closes when this resolves; when it throws, the dialog stays open and shows why. */
    onConfirm: (password: string) => void | Promise<void>;
};

/**
 * Asks for confirmation before an action that is hard to undo.
 * Radix provides the focus trap, Escape to close and the dialog's accessible name and description.
 */
export function ConfirmDialog(props: ConfirmDialogProps) {
    const { open, onOpenChange } = props;
    // The dialog is opened from state rather than from a Radix trigger, so Radix does not know which
    // element to give the focus back to: remember it when the dialog takes the focus.
    const opener = useRef<HTMLElement | null>(null);

    // Only mounted while open, so the typed text and the error start fresh every time.
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                onOpenAutoFocus={() => {
                    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
                }}
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    opener.current?.focus();
                }}
            >
                <ConfirmDialogBody {...props} />
            </DialogContent>
        </Dialog>
    );
}

function ConfirmDialogBody({
    onOpenChange,
    title,
    itemName,
    impact,
    confirmLabel = "Confirm",
    pendingLabel = "Working…",
    cancelLabel = "Cancel",
    destructive = false,
    requireTypedName = false,
    requirePassword = false,
    onConfirm,
}: ConfirmDialogProps) {
    const inputId = useId();
    const passwordId = useId();
    const [typed, setTyped] = useState("");
    const [password, setPassword] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // A ref, not only state: two clicks in the same tick both see the same render's `pending`.
    const running = useRef(false);

    const nameMatches = (!requireTypedName || typed === itemName) && (!requirePassword || password !== "");

    async function confirm() {
        if (running.current || !nameMatches) return;
        running.current = true;
        setPending(true);
        setError(null);
        try {
            await onConfirm(password);
            onOpenChange(false);
        } catch (failure) {
            setError(toApiError(failure).userMessage);
        } finally {
            running.current = false;
            setPending(false);
        }
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{impact}</DialogDescription>
            </DialogHeader>

            <p className="rounded-md border bg-muted px-3 py-2 text-sm">
                <span className="text-muted-foreground">Affected: </span>
                <strong className="break-words">{itemName}</strong>
            </p>

            {requireTypedName && (
                <div className="grid gap-2">
                    <Label htmlFor={inputId}>Type <strong>{itemName}</strong> to confirm</Label>
                    <Input
                        id={inputId}
                        value={typed}
                        onChange={(event) => setTyped(event.target.value)}
                        autoComplete="off"
                        disabled={pending}
                    />
                </div>
            )}

            {requirePassword && (
                <div className="grid gap-2">
                    <Label htmlFor={passwordId}>Password</Label>
                    <Input
                        id={passwordId}
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        disabled={pending}
                    />
                </div>
            )}

            {error && (
                <p role="alert" className="border-4 border-primary bg-card p-3 text-sm text-danger-text">
                    {error}
                </p>
            )}

            <DialogFooter>
                <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
                    {cancelLabel}
                </Button>
                <Button
                    type="button"
                    variant={destructive ? "destructive" : "default"}
                    disabled={pending || !nameMatches}
                    onClick={confirm}
                >
                    {pending ? pendingLabel : confirmLabel}
                </Button>
            </DialogFooter>
        </>
    );
}
