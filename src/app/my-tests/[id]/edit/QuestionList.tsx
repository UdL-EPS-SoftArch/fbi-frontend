"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { ApiError, toApiError } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { isValidScore, MaximumScore, MAX_SCORE } from "@/components/test-editor/questionScore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { questionRow, type QuestionRow } from "@/types/question";
import { getQuestionEditVersion } from "./questionVersion";

export type QuestionChange =
    | { kind: "add" | "edit"; question: QuestionRow }
    | { kind: "delete"; id: string };

type Props<Q extends QuestionRow> = {
    testId: string;
    questions: Q[];
    onChange: (change: QuestionChange) => void;
    onMove: (from: number, to: number) => void;
    disabled?: boolean;
    scoreValue?: (question: Q) => number;
    renderGrading?: (question: Q, disabled: boolean, index: number) => ReactNode;
    renderOptions?: (question: Q, disabled: boolean) => ReactNode;
    isIncomplete?: (question: Q) => boolean;
    stageChanges?: boolean;
    canAddQuestion?: () => boolean;
    onStatementDirtyChange?: (dirty: boolean) => void;
};

type StatementEditor = { kind: "add" } | { kind: "edit"; question: QuestionRow; etag?: string };

export function QuestionList<Q extends QuestionRow>({
    testId, questions, onChange, disabled, scoreValue, renderGrading, renderOptions, isIncomplete, stageChanges,
    canAddQuestion, onStatementDirtyChange, onMove,
}: Props<Q>) {
    const fieldId = useId();
    const [editor, setEditor] = useState<StatementEditor | null>(null);
    const [deleting, setDeleting] = useState<QuestionRow | null>(null);
    const [error, setApiError] = useState<ApiError | null>(null);
    const [conflict, setConflict] = useState(false);
    const [busy, setBusy] = useState(false);
    const running = useRef(false);
    const editTrigger = useRef<HTMLButtonElement | null>(null);
    const addTrigger = useRef<HTMLButtonElement | null>(null);
    const redirectForError = useApiErrorRedirect();
    const { register, reset, handleSubmit, setError, formState: { errors, isDirty } } =
        useForm<{ statement: string }>({ defaultValues: { statement: "" } });

    const statementDirty = editor !== null && isDirty;
    useEffect(() => {
        onStatementDirtyChange?.(statementDirty);
    }, [onStatementDirtyChange, statementDirty]);

    function showFailure(failure: unknown) {
        const apiError = toApiError(failure);
        if (redirectForError(apiError)) return;
        if ([404, 409, 412].includes(apiError.status)) {
            setConflict(true);
            setEditor(null);
            setDeleting(null);
        } else if (editor && apiError.fieldErrors.questionText) {
            setError("statement", { message: apiError.fieldErrors.questionText }, { shouldFocus: true });
        } else {
            setApiError(apiError);
        }
    }

    async function run(task: () => Promise<void>) {
        if (running.current || conflict || disabled) return;
        running.current = true;
        setBusy(true);
        setApiError(null);
        try {
            await task();
        } catch (failure) {
            showFailure(failure);
        } finally {
            running.current = false;
            setBusy(false);
        }
    }

    function startAdd(trigger: HTMLButtonElement) {
        editTrigger.current = trigger;
        setApiError(null);
        reset({ statement: "" });
        setEditor({ kind: "add" });
    }

    function startEdit(question: Q, trigger: HTMLButtonElement) {
        editTrigger.current = trigger;
        if (stageChanges) {
            setApiError(null);
            reset({ statement: question.text });
            setEditor({ kind: "edit", question });
            return;
        }
        return run(async () => {
            const version = await getQuestionEditVersion(question.id, question.text);
            if (!version.ok) throw new ApiError(version);
            reset({ statement: question.text });
            setEditor({ kind: "edit", question, etag: version.etag });
        });
    }

    function save(statement: string) {
        if (!editor) return;
        const questionText = statement.trim();
        if (stageChanges) {
            const question = editor.kind === "add"
                ? { id: crypto.randomUUID(), text: questionText, score: 1 }
                : { ...editor.question, text: questionText };
            onChange({ kind: editor.kind, question });
            setEditor(null);
            return;
        }
        return run(async () => {
            if (editor.kind === "add" && canAddQuestion?.() === false) {
                throw new ApiError({ status: 400, message: `Reduce the maximum score below ${MAX_SCORE.toLocaleString("en-US")} before adding a question.` });
            }
            const service = new QuestionService(clientAuthProvider());
            const updated = editor.kind === "add"
                ? await service.createQuestion({ test: `/tests/${testId}`, questionText })
                : await service.updateQuestion(editor.question.id, { questionText }, editor.etag);
            onChange({ kind: editor.kind, question: questionRow(updated) });
            setEditor(null);
        });
    }

    function remove(question: QuestionRow) {
        if (stageChanges) {
            onChange({ kind: "delete", id: question.id });
            setDeleting(null);
            requestAnimationFrame(() => addTrigger.current?.focus());
            return;
        }
        return run(async () => {
            await new QuestionService(clientAuthProvider()).deleteQuestion(question.id);
            onChange({ kind: "delete", id: question.id });
            requestAnimationFrame(() => addTrigger.current?.focus());
        });
    }

    const blocked = disabled || busy || conflict;
    const message = errors.statement?.message;
    const rows = questions.map(question => ({ question, score: scoreValue ? scoreValue(question) : question.score }));
    return (
        <section id="questions" tabIndex={-1} aria-label="Questions" className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2>Questions</h2>
                <Button ref={addTrigger} type="button" disabled={blocked}
                        onClick={event => startAdd(event.currentTarget)}>Add question</Button>
            </div>
            <MaximumScore scores={rows.map(({ question, score }) => question.annulled && isValidScore(score) ? 0 : score)}/>
            {questions.length === 0 && <p>This test has no questions yet.</p>}
            {questions.length > 0 && (
                <ol className="grid min-w-0 list-none gap-4" role="list">
                    {rows.map(({ question, score }, index) => {
                        const incomplete = isIncomplete?.(question);
                        return (
                            <li key={question.id} id={`question-${question.id}`} tabIndex={-1} className={`grid min-w-0 gap-3 border-2 bg-card p-4 ${incomplete ? "border-yellow-arcade" : "border-edge"}`}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-semibold">Question {index + 1}</p>
                                    {score === 0 && <p className="text-sm font-semibold">Not scored</p>}
                                </div>
                                {incomplete && <p className="text-sm font-semibold text-yellow-arcade">Incomplete question</p>}
                                {renderGrading ? renderGrading(question, blocked, index) : <p className="break-words">{question.text}</p>}
                                {renderOptions?.(question, blocked)}
                                <div className="flex flex-wrap gap-2">
                                    {([-1, 1] as const).map(offset => (
                                        <Button key={offset} type="button" variant="outline" data-move={offset}
                                                disabled={blocked || index + offset < 0 || index + offset >= rows.length}
                                                onClick={event => {
                                                    const card = event.currentTarget.closest("li");
                                                    onMove(index, index + offset);
                                                    requestAnimationFrame(() => {
                                                        const preferred = card?.querySelector<HTMLButtonElement>(
                                                            `button[data-move="${offset}"]:enabled`
                                                        );
                                                        const fallback = card?.querySelector<HTMLButtonElement>("button[data-move]:enabled");
                                                        (preferred ?? fallback)?.focus();
                                                    });
                                                }}>
                                            {offset < 0 ? "Move up" : "Move down"}
                                        </Button>
                                    ))}
                                    <Button type="button" variant="outline" disabled={blocked}
                                            onClick={event => void startEdit(question, event.currentTarget)}>Edit</Button>
                                    <Button type="button" variant="outline" disabled={blocked}
                                            onClick={() => { setApiError(null); setDeleting(question); }}>Delete</Button>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
            {!editor && <FormError error={error}/>}
            {conflict && (
                <div role="alert" className="grid justify-items-start gap-2 border-2 border-primary bg-card p-4">
                    <p>This test was changed by someone else – reload</p>
                    <Button type="button" variant="outline" onClick={() => window.location.reload()}>Reload</Button>
                </div>
            )}
            <Dialog open={editor !== null} onOpenChange={open => { if (!open && !running.current) setEditor(null); }}>
                <DialogContent
                    onCloseAutoFocus={event => { event.preventDefault(); editTrigger.current?.focus(); }}
                >
                    <DialogHeader>
                        <DialogTitle>{editor?.kind === "edit" ? "Edit question" : "Add question"}</DialogTitle>
                        <DialogDescription>Enter the statement students will see.</DialogDescription>
                    </DialogHeader>
                    <form aria-label="Question statement" noValidate className="grid min-w-0 gap-4"
                          onSubmit={event => {
                              event.stopPropagation();
                              void handleSubmit(({ statement }) => save(statement))(event);
                          }}>
                        <div className="grid gap-2">
                            <Label htmlFor={fieldId}>Statement</Label>
                            <Input id={fieldId} required readOnly={busy} maxLength={2000}
                                   aria-invalid={Boolean(message)} aria-describedby={message ? `${fieldId}-error` : undefined}
                                   {...register("statement", {
                                       validate: value => Boolean(value.trim()) || "Enter a question statement",
                                   })}/>
                            {message && <p id={`${fieldId}-error`} className="text-sm text-danger-text">{message}</p>}
                        </div>
                        <FormError error={error} shownFields={["questionText"]}/>
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" disabled={busy}>Save question</Button>
                            <Button type="button" variant="outline" disabled={busy} onClick={() => setEditor(null)}>Cancel</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
            <ConfirmDialog open={deleting !== null} onOpenChange={open => { if (!open) setDeleting(null); }}
                           title="Delete question?" itemName={deleting?.text ?? ""}
                           impact={stageChanges
                               ? "Saving the draft will remove the question and its answer options."
                               : "This permanently removes the question and its answer options."}
                           confirmLabel="Delete question" destructive
                           onConfirm={() => deleting ? remove(deleting) : undefined}/>
        </section>
    );
}
