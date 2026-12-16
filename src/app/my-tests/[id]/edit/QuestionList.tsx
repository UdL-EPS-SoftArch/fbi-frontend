"use client";

import { AnswerKey, type EditorQuestion } from "@/components/test-editor/answerKey";
import { EditorTabs } from "@/components/test-editor/editorTabs";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { ApiError, toApiError } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { ConfirmDialog } from "@/components/common/confirmDialog";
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
    disabled?: boolean;
    renderGrading?: (question: Q) => ReactNode;
    isIncomplete?: (question: Q) => boolean;
    stageChanges?: boolean;
    onStatementDirtyChange?: (dirty: boolean) => void;
};

type StatementEditor = { kind: "add" } | { kind: "edit"; question: QuestionRow; etag?: string };

export function QuestionList<Q extends QuestionRow>({
    testId, questions, onChange, disabled, renderGrading, isIncomplete, stageChanges, onStatementDirtyChange,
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
    return (
        <section aria-label="Questions" className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2>Questions</h2>
                <Button ref={addTrigger} type="button" disabled={blocked}
                        onClick={event => startAdd(event.currentTarget)}>Add question</Button>
            </div>
            {questions.length === 0 && <p>This test has no questions yet.</p>}
            {questions.length > 0 && (
                <ol className="grid min-w-0 list-none gap-4" role="list">
                    {questions.map((question, index) => {
                        const incomplete = isIncomplete?.(question);
                        return (
                            <li key={question.id} className={`grid min-w-0 gap-3 border-2 bg-card p-4 ${incomplete ? "border-yellow-arcade" : "border-edge"}`}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-semibold">Question {index + 1}</p>
                                    <p className="text-sm">Score: {question.score}</p>
                                </div>
                                {incomplete && <p className="text-sm font-semibold text-yellow-arcade">Incomplete question</p>}
                                {renderGrading ? renderGrading(question) : <p className="break-words">{question.text}</p>}
                                <div className="flex flex-wrap gap-2">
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

export function CustomQuestionList({ testId, initialQuestions, children }: {
    testId: string;
    initialQuestions: EditorQuestion[];
    children: ReactNode;
}) {
    const [questions, setQuestions] = useState(initialQuestions);

    function changeQuestion(change: QuestionChange) {
        setQuestions(current => {
            if (change.kind === "delete") return current.filter(question => question.id !== change.id);
            if (change.kind === "add") return [...current, { ...change.question, answerId: "", options: [] }];
            return current.map(question =>
                question.id === change.question.id ? { ...question, ...change.question } : question);
        });
    }

    return (
        <EditorTabs answerKey={<AnswerKey questions={questions}/>}>
            {children}
            <QuestionList testId={testId} questions={questions} onChange={changeQuestion}/>
        </EditorTabs>
    );
}
