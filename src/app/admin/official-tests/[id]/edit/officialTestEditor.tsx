"use client";

import { useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError, toApiError } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { TestService } from "@/api/testApi";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { prepareOfficialTestEdits } from "./actions";
import type { EditorQuestion, OfficialTestEdit, QuestionValues, TestDetails } from "./editTypes";

type Props = {
    id: string;
    details: TestDetails;
    questions: EditorQuestion[];
    attemptCount: number;
};

type FormValues = {
    details: TestDetails;
    questions: QuestionValues[];
};

type PreparedEdits = { edits: OfficialTestEdit[]; etags: string[] };

function submittedAttemptsWarning(count: number) {
    return `${count} submitted attempts: their scores won't change. For changes to answers or scoring, withdraw this test and publish a new one`;
}

export function OfficialTestEditor({ id, details, questions, attemptCount }: Props) {
    const formId = useId();
    const defaultValues: FormValues = {
        details,
        questions: questions.map(({ score, answerId }) => ({ score, answerId })),
    };
    const saved = useRef(defaultValues);
    const { register, control, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues });
    const redirectForError = useApiErrorRedirect();
    const [savedTitle, setSavedTitle] = useState(details.title);
    const [submittedCount, setSubmittedCount] = useState(attemptCount);
    const [pending, setPending] = useState<PreparedEdits | null>(null);
    const [busy, setBusy] = useState(false);
    const running = useRef(false);
    const [conflict, setConflict] = useState(false);
    const [error, setError] = useState<ApiError | null>(null);
    const [status, setStatus] = useState("");

    function showFailure(failure: unknown) {
        const apiError = toApiError(failure);
        if (redirectForError(apiError)) return;
        if (apiError.status === 409 || apiError.status === 412 || apiError.status === 404) {
            setConflict(true);
        } else {
            setError(apiError);
        }
    }

    async function save({ edits, etags }: PreparedEdits) {
        const auth = clientAuthProvider();
        const tests = new TestService(auth);
        const questionService = new QuestionService(auth);
        const answers = new AnswerOptionService(auth);
        let completed = 0;
        // The API commits each resource separately. Retain the successful values for a retry.
        try {
            for (const [index, edit] of edits.entries()) {
                const etag = etags[index];
                if (edit.kind === "details") {
                    const updated = await tests.updateTest(id, edit.next, etag);
                    saved.current.details = { title: updated.title, description: updated.description ?? "" };
                    setSavedTitle(updated.title);
                } else {
                    const question = saved.current.questions[questions.findIndex(item => item.id === edit.questionId)];
                    if (edit.kind === "score") {
                        const updated = await questionService.updateQuestion(edit.questionId, { score: edit.next }, etag);
                        question.score = updated.score;
                    } else {
                        await answers.updateAnswerOption(edit.next, { isCorrect: true }, etag);
                        question.answerId = edit.next;
                    }
                }
                completed++;
            }
        } catch (failure) {
            if (completed) setStatus("Some changes were saved.");
            throw failure;
        }
        reset(saved.current);
        setStatus("Changes saved.");
    }

    async function runSave(task: () => Promise<void>) {
        if (running.current || conflict) return;
        running.current = true;
        setBusy(true);
        setError(null);
        setStatus("");
        try {
            await task();
        } catch (failure) {
            showFailure(failure);
        } finally {
            running.current = false;
            setBusy(false);
        }
    }

    function submit(values: FormValues) {
        if (pending) return;
        return runSave(async () => {
            const edits: OfficialTestEdit[] = [];
            const nextDetails = { title: values.details.title.trim(), description: values.details.description };
            const previousDetails = saved.current.details;
            if (nextDetails.title !== previousDetails.title || nextDetails.description !== previousDetails.description) {
                edits.push({ kind: "details", previous: previousDetails, next: nextDetails });
            }
            for (const [index, { score, answerId }] of values.questions.entries()) {
                const previous = saved.current.questions[index];
                const questionId = questions[index].id;
                if (score !== previous.score) edits.push({ kind: "score", questionId, previous: previous.score, next: score });
                if (answerId !== previous.answerId) edits.push({ kind: "answer", questionId, previous: previous.answerId, next: answerId });
            }
            if (edits.length === 0) {
                setStatus("No changes to save.");
                return;
            }

            const checked = await prepareOfficialTestEdits(id, edits);
            if (!checked.ok) throw new ApiError({ status: checked.status, message: checked.message });
            setSubmittedCount(checked.attemptCount);
            const prepared = { edits, etags: checked.etags };
            if (checked.attemptCount > 0 && edits.some(edit => edit.kind !== "details")) {
                setPending(prepared);
                return;
            }
            await save(prepared);
        });
    }

    return (
        <div className="grid gap-5">
            <header className="grid min-w-0 gap-2">
                <h1 id={`${formId}-heading`}>Edit official test</h1>
                <p className="break-words">{savedTitle}</p>
            </header>
            <form aria-labelledby={`${formId}-heading`} className="grid min-w-0 gap-5" noValidate
                  onSubmit={event => void handleSubmit(submit)(event)}>
                {submittedCount > 0 && (
                    <p className="break-words border-2 border-primary bg-card p-4" role="status">
                        {submittedAttemptsWarning(submittedCount)}
                    </p>
                )}
                <fieldset className="grid min-w-0 gap-5" disabled={busy || conflict}>
                    <div className="grid gap-2">
                        <Label htmlFor={`${formId}-title`}>Title</Label>
                        <Input id={`${formId}-title`} aria-invalid={Boolean(errors.details?.title)}
                               aria-describedby={errors.details?.title ? `${formId}-title-error` : undefined}
                               {...register("details.title", { validate: value => !!value.trim() || "Enter a title." })}/>
                        {errors.details?.title && <p id={`${formId}-title-error`} className="text-sm text-danger-text">
                            {errors.details.title.message}
                        </p>}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`${formId}-description`}>Description</Label>
                        <Textarea id={`${formId}-description`} maxLength={500} {...register("details.description")}/>
                    </div>
                    {questions.map((question, index) => {
                        const scoreId = `${formId}-score-${question.id}`;
                        const answerLabel = `${formId}-answer-${question.id}`;
                        const scoreError = errors.questions?.[index]?.score;
                        return (
                            <fieldset key={question.id} className="grid min-w-0 gap-4 border-2 border-edge bg-card p-4">
                                <legend className="max-w-full break-words px-1 font-semibold">{question.text}</legend>
                                <div className="grid max-w-36 gap-2">
                                    <Label htmlFor={scoreId}>Score</Label>
                                    <Input id={scoreId} type="number" min={0} max={2147483647} step={1}
                                           aria-invalid={Boolean(scoreError)}
                                           aria-describedby={scoreError ? `${scoreId}-error` : undefined}
                                           {...register(`questions.${index}.score`, {
                                               valueAsNumber: true,
                                               validate: value => (Number.isInteger(value) && value >= 0 && value <= 2147483647)
                                                   || "Enter a non-negative whole number up to 2,147,483,647.",
                                           })}/>
                                    {scoreError && <p id={`${scoreId}-error`} className="text-sm text-danger-text">
                                        {scoreError.message}
                                    </p>}
                                </div>
                                {question.options.length > 0 && (
                                    <div className="grid gap-2">
                                        <p id={answerLabel} className="text-sm font-semibold">Correct answer</p>
                                        <Controller control={control} name={`questions.${index}.answerId`}
                                                    render={({ field }) => (
                                            <RadioGroup aria-labelledby={answerLabel} value={field.value} onValueChange={field.onChange}
                                                        disabled={busy || conflict}>
                                                {question.options.map(option => {
                                                    const optionId = `${answerLabel}-${option.id}`;
                                                    return (
                                                        <div className="flex min-w-0 items-center gap-2" key={option.id}>
                                                            <RadioGroupItem id={optionId} value={option.id}/>
                                                            <Label className="min-w-0 break-words py-2" htmlFor={optionId}>{option.text}</Label>
                                                        </div>
                                                    );
                                                })}
                                            </RadioGroup>
                                        )}/>
                                    </div>
                                )}
                            </fieldset>
                        );
                    })}
                </fieldset>
                <Button type="submit" className="justify-self-start" aria-disabled={busy || conflict}>
                    {busy ? "Saving…" : "Save changes"}
                </Button>
                <FormError error={error}/>
                {conflict && (
                    <div role="alert" className="grid justify-items-start gap-2 border-2 border-primary bg-card p-4">
                        <p>Changed by another administrator – reload</p>
                        <Button type="button" variant="outline" onClick={() => window.location.reload()}>Reload</Button>
                    </div>
                )}
                <p role="status" className="empty:hidden">{status}</p>
            </form>
            <ConfirmDialog
                open={pending !== null}
                onOpenChange={open => { if (!open && !running.current) setPending(null); }}
                title="Save changes to this official test?"
                itemName={savedTitle}
                impact={submittedAttemptsWarning(submittedCount)}
                confirmLabel="Save changes"
                pendingLabel="Saving…"
                onConfirm={() => pending ? runSave(() => save(pending)) : undefined}
            />
        </div>
    );
}
