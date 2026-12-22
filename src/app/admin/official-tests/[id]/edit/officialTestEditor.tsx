"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError, toApiError, type PublicationRequirement } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { TestService } from "@/api/testApi";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { AnswerOptionsEditor } from "@/components/test-editor/answerOptionsEditor";
import { maximumScore, MAX_SCORE, QuestionScore, scoreRules } from "@/components/test-editor/questionScore";
import { saveEditorOptions, stageOptionChange, type EditorOptions, type OptionChange, type OptionDraft } from "@/lib/editorOptions";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { applyDetailErrors, DETAIL_FIELDS, OfficialTestDetailsFields } from "../../officialTestDetailsFields";
import { detailsOf, detailsPayload, sameDetails, type SubjectChoice } from "../../testDetails";
import { AnswerKey } from "@/components/test-editor/answerKey";
import { PublicationChecklist, usePublicationTarget } from "@/components/test-editor/PublicationChecklist";
import { EditorTabs } from "@/components/test-editor/editorTabs";
import { QuestionList, type QuestionChange } from "@/app/my-tests/[id]/edit/QuestionList";
import { prepareOfficialTestEdits } from "./actions";
import type { EditorQuestion, OfficialTestEdit, QuestionValues, TestDetails } from "./editTypes";

type Props = {
    id: string;
    details: TestDetails;
    subjectChoices: SubjectChoice[];
    questions: EditorQuestion[];
    attemptCount: number;
    isDraft: boolean;
    validatedBy?: string | null;
    validatedAt?: string | null;
};

type FormValues = {
    details: TestDetails;
    questions: Record<string, QuestionValues>;
};

type PreparedEdits = { edits: OfficialTestEdit[]; etags: (string | undefined)[] };

const questionKey = (id: string) => `q${id}`;

function submittedAttemptsWarning(count: number) {
    return `${count} submitted attempts: their scores won't change. For changes to answers or scoring, withdraw this test and publish a new one`;
}

const validationDate = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
});

export function OfficialTestEditor({
    id, details, subjectChoices, questions: initialQuestions, attemptCount, isDraft, validatedBy, validatedAt,
}: Props) {
    const router = useRouter();
    usePublicationTarget();
    const [refreshing, startRefresh] = useTransition();
    const [marking, setMarking] = useState(false);
    const [validationError, setValidationError] = useState<ApiError | null>(null);
    const formId = useId();
    const [questions, setQuestions] = useState(initialQuestions);
    const savedOrder = useRef(initialQuestions.map(question => question.id));
    const [optionValues, setOptionValues] = useState<Record<string, EditorOptions>>({});
    const optionDrafts = useRef(new Map<string, OptionDraft>());
    const defaultValues: FormValues = {
        details,
        questions: Object.fromEntries(questions.map(({ id, score }) => [questionKey(id), { score }])),
    };
    const saved = useRef(defaultValues);
    const form = useForm({ defaultValues });
    const { register, control, handleSubmit, reset, setValue, unregister, setError: setFieldError, formState: { errors } } = form;
    const grading = useWatch({ control, name: "questions" });
    const redirectForError = useApiErrorRedirect();
    const [savedTitle, setSavedTitle] = useState(details.title);
    const [submittedCount, setSubmittedCount] = useState(attemptCount);
    const [pending, setPending] = useState<PreparedEdits | null>(null);
    const [busy, setBusy] = useState(false);
    const running = useRef(false);
    const [conflict, setConflict] = useState(false);
    const [error, setError] = useState<ApiError | null>(null);
    const [status, setStatus] = useState("");
    const [requirements, setRequirements] = useState<PublicationRequirement[] | null>(null);

    function showFailure(failure: unknown) {
        const apiError = toApiError(failure);
        if (redirectForError(apiError)) return;
        if (apiError.status === 409 || apiError.status === 412 || apiError.status === 404) {
            setConflict(true);
        } else {
            applyDetailErrors(apiError, setFieldError);
            setError(apiError);
        }
    }

    async function save({ edits, etags }: PreparedEdits) {
        const auth = clientAuthProvider();
        const tests = new TestService(auth);
        const questionService = new QuestionService(auth);
        const answers = new AnswerOptionService(auth);
        let completed = false;
        // The API commits each resource separately. Retain the successful values for a retry.
        try {
            for (const [index, edit] of edits.entries()) {
                const etag = etags[index];
                if (edit.kind === "details") {
                    const updated = await tests.updateTest(id, detailsPayload(edit.next), etag);
                    saved.current.details = detailsOf(updated, edit.next.subject);
                    setSavedTitle(updated.title);
                } else if (edit.kind === "score") {
                    const updated = await questionService.updateQuestion(edit.questionId, { score: edit.next }, etag);
                    saved.current.questions[questionKey(edit.questionId)].score = updated.score;
                    setQuestions(current => current.map(item =>
                        item.id === edit.questionId ? { ...item, score: updated.score } : item));
                } else if (edit.kind === "order") {
                    await questionService.reorderQuestions(id, edit.questionIds);
                    savedOrder.current = edit.questionIds;
                } else {
                    const draft = optionDrafts.current.get(edit.questionId)!;
                    const before = draft.saved;
                    try {
                        await saveEditorOptions(answers, edit.questionId, draft, edit.answerId);
                        optionDrafts.current.delete(edit.questionId);
                        clearOptionValues(edit.questionId);
                    } finally {
                        if (before !== draft.saved) {
                            const persisted = draft.saved;
                            setQuestions(current => current.map(item =>
                                item.id === edit.questionId ? { ...item, ...persisted } : item));
                            completed = true;
                        }
                    }
                }
                completed = true;
            }
        } catch (failure) {
            if (completed) setStatus("Some changes were saved.");
            throw failure;
        } finally {
            if (completed) refreshValidation();
        }
        reset(saved.current);
        setStatus("Changes saved.");
    }

    async function runSave(task: () => Promise<void>) {
        if (running.current || conflict) return;
        running.current = true;
        setBusy(true);
        setError(null);
        setRequirements(null);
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

    function submit(values: FormValues, check = false) {
        if (pending) return;
        const proposed = questions.map(question => ({ ...question, score: values.questions[questionKey(question.id)].score }));
        if (maximumScore(proposed) > MAX_SCORE) return;
        return runSave(async () => {
            const edits: OfficialTestEdit[] = [];
            const nextDetails = values.details;
            const previousDetails = saved.current.details;
            if (!sameDetails(nextDetails, previousDetails)) {
                edits.push({ kind: "details", previous: previousDetails, next: nextDetails });
            }
            for (const { id: questionId } of questions) {
                const key = questionKey(questionId);
                const { score } = values.questions[key];
                const previous = saved.current.questions[key];
                if (score !== previous.score) {
                    const edit: OfficialTestEdit = { kind: "score", questionId, previous: previous.score, next: score };
                    // Bound the intermediate totals while the API commits scores one question at a time.
                    if (score < previous.score) edits.unshift(edit);
                    else edits.push(edit);
                }
                const draft = optionDrafts.current.get(questionId);
                const answerId = optionValues[questionId]?.answerId ?? "";
                if (draft && (draft.writes.length || answerId !== draft.saved.answerId)) {
                    if (!isDraft && !answerId) {
                        throw new ApiError({ status: 400, message: "Choose a correct answer before saving changes to a published test." });
                    }
                    edits.push({ kind: "options", questionId, answerId });
                }
            }
            const questionIds = questions.map(question => question.id);
            if (questionIds.some((questionId, index) => questionId !== savedOrder.current[index])) {
                edits.push({ kind: "order", questionIds });
            }
            const checkPublication = async () => {
                if (check) setRequirements((await new TestService(clientAuthProvider()).getPublicationCheck(id)).requirements);
            };
            if (edits.length === 0) {
                if (!check) setStatus("No changes to save.");
                await checkPublication();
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
            await checkPublication();
        });
    }

    function refreshValidation() {
        if (isDraft || validatedAt) startRefresh(() => router.refresh());
    }

    async function markAsValidated() {
        if (running.current || refreshing || conflict || pending) return;
        running.current = true;
        setMarking(true);
        setValidationError(null);
        try {
            await new TestService(clientAuthProvider()).validateOfficialDraft(id);
            refreshValidation();
        } catch (failure) {
            const apiError = toApiError(failure);
            if (!redirectForError(apiError)) setValidationError(apiError);
        } finally {
            running.current = false;
            setMarking(false);
        }
    }

    function changeOptions(question: EditorQuestion, change: OptionChange) {
        const value = optionValues[question.id] ?? question;
        const updated = stageOptionChange(optionDrafts.current, { ...value, id: question.id }, change);
        setOptionValues(current => ({ ...current, [question.id]: updated }));
        setStatus("");
    }

    function clearOptionValues(questionId: string) {
        setOptionValues(current => {
            const next = { ...current };
            delete next[questionId];
            return next;
        });
    }

    function changeQuestions(change: QuestionChange) {
        refreshValidation();
        if (change.kind === "delete") {
            const key = questionKey(change.id);
            optionDrafts.current.delete(change.id);
            clearOptionValues(change.id);
            savedOrder.current = savedOrder.current.filter(id => id !== change.id);
            delete saved.current.questions[key];
            unregister(`questions.${key}`);
            setQuestions(current => current.filter(question => question.id !== change.id));
        } else if (change.kind === "add") {
            savedOrder.current.push(change.question.id);
            const values = { score: change.question.score };
            const key = questionKey(change.question.id);
            saved.current.questions[key] = values;
            setValue(`questions.${key}`, values);
            setQuestions(current => [...current, { ...change.question, answerId: "", options: [] }]);
        } else {
            setQuestions(current => current.map(question =>
                question.id === change.question.id ? { ...question, text: change.question.text } : question));
        }
    }

    const preview = isDraft && (
        <Link href={`/my-tests/${id}/preview`} className={buttonVariants({ variant: "outline" })}>Preview</Link>
    );
    const blocked = busy || marking || conflict;

    return (
        <div className="grid gap-5">
            <header className="grid min-w-0 gap-2">
                <h1 id={`${formId}-heading`}>Edit official test</h1>
                <p className="break-words">{savedTitle}</p>
                {validatedBy && validatedAt && (
                    <Badge className="max-w-full whitespace-normal text-left [overflow-wrap:anywhere]" role="status">
                        <span>Validated by {validatedBy} on <time dateTime={validatedAt}>{validationDate.format(new Date(validatedAt))}</time> UTC</span>
                    </Badge>
                )}
            </header>
            <EditorTabs answerKey={<AnswerKey questions={questions}/>} validation={isDraft && (
                <div className="grid min-w-0 gap-4">
                    <div className="flex flex-wrap gap-2">
                        {preview}
                        <Button type="button" disabled={blocked || refreshing || pending !== null}
                                onClick={() => void markAsValidated()}>
                            {marking ? "Marking as validated…" : "Mark as validated"}
                        </Button>
                    </div>
                    <FormError error={validationError}/>
                    <AnswerKey questions={questions}/>
                </div>
            )}>
                {preview && <div>{preview}</div>}
                <FormProvider {...form}>
                    <form aria-labelledby={`${formId}-heading`} className="grid min-w-0 gap-5" noValidate
                          onSubmit={event => void handleSubmit(values => submit(values))(event)}>
                        {submittedCount > 0 && (
                            <p className="break-words border-2 border-primary bg-card p-4" role="status">
                                {submittedAttemptsWarning(submittedCount)}
                            </p>
                        )}
                        {(error?.publicationRequirements ?? requirements) && (
                            <PublicationChecklist requirements={(error?.publicationRequirements ?? requirements)!} fieldPrefix="official-"/>
                        )}
                        {isDraft && <Button id="publication-check" type="button" variant="outline" disabled={blocked || refreshing || pending !== null}
                                           className="justify-self-start" onClick={() => void handleSubmit(values => submit(values, true))()}>
                            Publication check
                        </Button>}
                        <fieldset className="grid min-w-0 gap-5" disabled={blocked}>
                            <OfficialTestDetailsFields idPrefix="official" subjectChoices={subjectChoices}
                                                       subjectLocked={submittedCount > 0}/>
                            <QuestionList testId={id} questions={questions} disabled={blocked || pending !== null}
                                          onMove={(from, to) => {
                                              setStatus("");
                                              setQuestions(current => {
                                                  const next = [...current];
                                                  [next[from], next[to]] = [next[to], next[from]];
                                                  return next;
                                              });
                                          }}
                                          onChange={changeQuestions}
                                          scoreValue={question => grading[questionKey(question.id)]?.score ?? question.score}
                                          canAddQuestion={() => maximumScore(questions) < MAX_SCORE}
                                          isIncomplete={question => {
                                              const value = optionValues[question.id] ?? question;
                                              return isDraft && (value.options.length < 2 || !value.answerId);
                                          }}
                                          renderGrading={(question, disabled) => {
                                const key = questionKey(question.id);
                                return (
                                    <fieldset key={question.id} className="grid min-w-0 gap-4">
                                        <legend className="max-w-full break-words px-1 font-semibold">{question.text}</legend>
                                        <QuestionScore field={register(`questions.${key}.score`, scoreRules)}
                                                       error={errors.questions?.[key]?.score?.message}/>
                                        <AnswerOptionsEditor value={optionValues[question.id] ?? question}
                                                             disabled={disabled}
                                                             onChange={change => changeOptions(question, change)}/>
                                    </fieldset>
                                );
                            }}/>
                        </fieldset>
                        <Button type="submit" className="justify-self-start" aria-disabled={blocked}>
                            {busy ? "Saving…" : "Save changes"}
                        </Button>
                        <FormError error={error?.publicationRequirements ? null : error} shownFields={DETAIL_FIELDS}/>
                        {conflict && (
                            <div role="alert" className="grid justify-items-start gap-2 border-2 border-primary bg-card p-4">
                                <p>Changed by another administrator – reload</p>
                                <Button type="button" variant="outline" onClick={() => window.location.reload()}>Reload</Button>
                            </div>
                        )}
                        <p role="status" className="empty:hidden">{status}</p>
                    </form>
                </FormProvider>
            </EditorTabs>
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
