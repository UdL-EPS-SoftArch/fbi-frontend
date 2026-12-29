"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError, toApiError, type PublicationRequirement } from "@/api/apiError";
import { QuestionService } from "@/api/questionApi";
import { AnswerKey, type EditorQuestion } from "@/components/test-editor/answerKey";
import { AnswerOptionsEditor } from "@/components/test-editor/answerOptionsEditor";
import { saveEditorOptions, stageOptionChange, type OptionChange, type OptionDraft } from "@/lib/editorOptions";
import { PublicationChecklist } from "@/components/test-editor/PublicationChecklist";
import { EditorTabs } from "@/components/test-editor/editorTabs";
import { isValidScore, maximumScore, MAX_SCORE, QuestionScore, scoreRules } from "@/components/test-editor/questionScore";
import { questionRow } from "@/types/question";
import { useUnsavedDraftWarning } from "@/lib/useUnsavedDraftWarning";
import { QuestionList, type QuestionChange } from "./QuestionList";
import { getQuestionEditVersion } from "./questionVersion";
import { TestService } from "@/api/testApi";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

const fields = ["title", "description", "subject"] as const;
type Field = typeof fields[number];
type Details = Record<Field, string>;
type EditorValues = Details & { questions: EditorQuestion[] };

type Props = {
    id: string;
    details: Details;
    subjectChoices: { uri: string; name: string; archived: boolean }[];
    submittedAttemptCount: number;
    initialQuestions: EditorQuestion[];
    isDraft: boolean;
};

export function CustomTestEditor({ id, details, subjectChoices, submittedAttemptCount, initialQuestions, isDraft }: Props) {
    const router = useRouter();
    const formId = useId();
    const redirectOnError = useApiErrorRedirect();
    const [error, setApiError] = useState<ApiError | null>(null);
    const retryIn = useRetryCountdown(error);
    const savedDetails = useRef(details);
    const savedQuestions = useRef(new Map(initialQuestions.map(question => [question.id, question])));
    const optionDrafts = useRef(new Map<string, OptionDraft>());
    const saving = useRef(false);
    const [saved, setSaved] = useState(false);
    const [published, setPublished] = useState(false);
    const [publishDialogOpen, setPublishDialogOpen] = useState(false);
    const [visibility, setVisibility] = useState("private");
    const publicId = useId();
    const privateId = useId();
    const [statementDirty, setStatementDirty] = useState(false);
    const { register, control, handleSubmit, reset, setValue, setError,
        formState: { defaultValues, errors, isDirty, isSubmitting } } =
        useForm<EditorValues>({ defaultValues: { ...details, questions: initialQuestions } });
    const { append, remove, move } = useFieldArray({ control, name: "questions" });
    const questions = useWatch({ control, name: "questions" });
    useUnsavedDraftWarning(isDraft && (isDirty || statementDirty));
    const detailPath = `/tests/${id}`;
    const [requirements, setRequirements] = useState<PublicationRequirement[] | null>(null);
    const checklist = error?.publicationRequirements ?? requirements;
    const answerKeyQuestions = questions.map(question => isValidScore(question.score) ? question : {
        ...question,
        score: defaultValues?.questions?.find(saved => saved?.id === question.id)?.score ?? 1,
    });

    function changeQuestion(change: QuestionChange) {
        setSaved(false);
        const persisted = savedQuestions.current;
        if (change.kind === "add") {
            const question = { ...change.question, answerId: "", options: [] };
            if (!isDraft) persisted.set(question.id, question);
            append(question);
            return;
        }
        const id = change.kind === "delete" ? change.id : change.question.id;
        const index = questions.findIndex(question => question.id === id);
        if (index < 0) return;
        if (change.kind === "delete") {
            optionDrafts.current.delete(id);
            if (!isDraft) persisted.delete(id);
            remove(index);
        } else {
            const previous = persisted.get(id);
            if (!isDraft && previous) persisted.set(id, { ...previous, text: change.question.text });
            setValue(`questions.${index}.text`, change.question.text, { shouldDirty: true });
        }
    }

    function changeOptions(question: EditorQuestion, change: OptionChange) {
        const index = questions.findIndex(item => item.id === question.id);
        const updated = stageOptionChange(optionDrafts.current, question, change);
        setSaved(false);
        setValue(`questions.${index}`, { ...question, ...updated }, { shouldDirty: true });
    }

    async function persistQuestions(current: EditorQuestion[], service: QuestionService, options: AnswerOptionService) {
        const persisted = savedQuestions.current;
        const kept = new Set(current.map(question => question.id));
        const removed = Array.from(persisted.values()).filter(question => !kept.has(question.id));
        async function removeQuestions() {
            for (const question of removed) {
                if (!persisted.has(question.id)) continue;
                await service.deleteQuestion(question.id);
                persisted.delete(question.id);
            }
        }
        if (maximumScore(current) + maximumScore(removed) > MAX_SCORE) await removeQuestions();

        const next = [...current];
        const decreases = ([, question]: [number, EditorQuestion]) => question.score < (persisted.get(question.id)?.score ?? 0);
        const ordered = Array.from(current.entries()).sort((left, right) => Number(decreases(right)) - Number(decreases(left)));
        for (const [index, question] of ordered) {
            const previous = persisted.get(question.id);
            const draft = optionDrafts.current.get(question.id);
            let updated = question;
            if (!previous) {
                const created = await service.createQuestion({ test: `/tests/${id}`, questionText: question.text, score: question.score });
                updated = { ...question, ...questionRow(created) };
                if (draft) {
                    optionDrafts.current.delete(question.id);
                    optionDrafts.current.set(updated.id, draft);
                }
                setValue(`questions.${index}`, updated, { shouldDirty: true });
            } else if (question.text !== previous.text || question.score !== previous.score) {
                const version = await getQuestionEditVersion(question.id, previous.text, previous.score);
                if (!version.ok) throw new ApiError(version);
                const changes = {
                    ...(question.text !== previous.text && { questionText: question.text }),
                    ...(question.score !== previous.score && { score: question.score }),
                };
                const edited = await service.updateQuestion(question.id, changes, version.etag);
                updated = { ...question, ...questionRow(edited) };
            }
            if (draft) {
                persisted.set(updated.id, { ...updated, ...draft.saved });
                const savedOptions = await saveEditorOptions(options, updated.id, draft, question.answerId);
                updated = { ...updated, ...savedOptions };
                optionDrafts.current.delete(updated.id);
                setValue(`questions.${index}`, updated, { shouldDirty: true });
            }
            persisted.set(updated.id, updated);
            next[index] = updated;
        }
        await removeQuestions();
        return next;
    }

    async function save(values: EditorValues, action: "save" | "check" | "publish" = "save", isPublic = false) {
        if (saving.current || (isDraft && published) || maximumScore(values.questions) > MAX_SCORE) return;
        saving.current = true;
        setApiError(null);
        setRequirements(null);
        setSaved(false);
        const changes: Partial<Details> = {};
        for (const field of fields) {
            if (values[field] !== savedDetails.current[field]) changes[field] = values[field];
        }

        try {
            if (!isDraft && values.questions.some(question => optionDrafts.current.has(question.id) && !question.answerId)) {
                throw new ApiError({ status: 400, message: "Choose a correct answer before saving changes to a published test." });
            }
            const auth = clientAuthProvider();
            if (Object.keys(changes).length > 0) {
                await new TestService(auth).updateTest(id, changes);
                savedDetails.current = { ...savedDetails.current, ...changes };
            }
            const service = new QuestionService(auth);
            const questions = await persistQuestions(values.questions, service, new AnswerOptionService(auth));
            const storedOrder = [...savedQuestions.current.keys()];
            if (questions.some((question, index) => question.id !== storedOrder[index])) {
                await service.reorderQuestions(id, questions.map(question => question.id));
                savedQuestions.current = new Map(questions.map(question => [question.id, question]));
            }
            if (isDraft) {
                reset({ ...savedDetails.current, questions });
                setSaved(true);
                const tests = new TestService(auth);
                if (action === "publish") {
                    await tests.publish(id, isPublic);
                    setPublished(true);
                    setSaved(false);
                    router.replace(detailPath);
                    router.refresh();
                } else if (action === "check") {
                    setRequirements((await tests.getPublicationCheck(id)).requirements);
                }
                return;
            }
            router.replace(detailPath);
            router.refresh();
        } catch (failure) {
            const apiError = toApiError(failure);
            if (redirectOnError(apiError)) return;
            applyFieldErrors(apiError, setError, fields);
            setApiError(apiError);
        } finally {
            saving.current = false;
        }
    }

    const form = (
        <form id={formId} aria-labelledby="custom-test-editor" noValidate onSubmit={event => void handleSubmit(values => save(values))(event)}
              className="grid min-w-0 gap-5">
            {submittedAttemptCount > 0 && (
                <p className="border-l-4 border-yellow-arcade bg-surface-1 p-4 text-yellow-arcade">
                    {submittedAttemptCount === 1
                        ? "1 attempt exists; past scores won't change"
                        : `${submittedAttemptCount} attempts exist; past scores won't change`}
                </p>
            )}
            {checklist ? <PublicationChecklist requirements={checklist}/> : <FormError error={error} shownFields={fields}/>}
            <fieldset disabled={isSubmitting} className="grid min-w-0 gap-5">
                <div className="grid gap-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" defaultValue={details.title} required aria-invalid={Boolean(errors.title)}
                           aria-describedby={errors.title ? "title-error" : undefined} {...register("title")}/>
                    {errors.title && <p id="title-error" className="text-sm text-danger-text">{errors.title.message}</p>}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" defaultValue={details.description} rows={4} maxLength={500} aria-invalid={Boolean(errors.description)}
                              aria-describedby={errors.description ? "description-error" : undefined}
                              {...register("description")}/>
                    {errors.description && (
                        <p id="description-error" className="text-sm text-danger-text">{errors.description.message}</p>
                    )}
                </div>
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="subject">Subject</Label>
                    <select id="subject" defaultValue={details.subject} required aria-invalid={Boolean(errors.subject)}
                            aria-describedby={errors.subject ? "subject-error" : undefined}
                            className="min-h-11 w-full min-w-0 border border-input bg-card px-3 text-foreground"
                            {...register("subject")}>
                        {subjectChoices.map(subject => (
                            <option key={subject.uri} value={subject.uri}>
                                {subject.name}{subject.archived ? " (archived)" : ""}
                            </option>
                        ))}
                    </select>
                    {errors.subject && <p id="subject-error" className="text-sm text-danger-text">{errors.subject.message}</p>}
                </div>
            </fieldset>
            <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={isSubmitting || (isDraft && published) || retryIn > 0}>{isDraft ? "Save draft" : "Save changes"}</Button>
                {isDraft && !published && <>
                    <Button id="publication-check" type="button" variant="outline" disabled={isSubmitting || statementDirty || retryIn > 0}
                            onClick={() => void handleSubmit(values => save(values, "check"))()}>Publication check</Button>
                    <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
                        <DialogTrigger asChild>
                            <Button type="button" disabled={isSubmitting || statementDirty || retryIn > 0}
                                    onClick={() => setVisibility("private")}>Publish</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Publish custom test</DialogTitle>
                                <DialogDescription>Choose who can access your published test.</DialogDescription>
                            </DialogHeader>
                            <RadioGroup aria-label="Visibility" value={visibility} onValueChange={setVisibility}>
                                <div className="flex items-start gap-3 border border-edge p-3">
                                    <RadioGroupItem id={publicId} value="public" aria-describedby={`${publicId}-description`} className="mt-1"/>
                                    <div className="grid gap-1">
                                        <Label htmlFor={publicId}>Public</Label>
                                        <p id={`${publicId}-description`} className="text-sm text-text-2">Anyone can find it in the test catalog.</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3 border border-edge p-3">
                                    <RadioGroupItem id={privateId} value="private" aria-describedby={`${privateId}-description`} className="mt-1"/>
                                    <div className="grid gap-1">
                                        <Label htmlFor={privateId}>Private</Label>
                                        <p id={`${privateId}-description`} className="text-sm text-text-2">Only signed-in users with the direct link can open and take it. It is hidden from public listings.</p>
                                    </div>
                                </div>
                            </RadioGroup>
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                                <Button type="button" onClick={() => {
                                    setPublishDialogOpen(false);
                                    void handleSubmit(values => save(values, "publish", visibility === "public"))();
                                }}>Publish</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </>}
                <Button variant="outline" asChild><Link href={detailPath}>Cancel</Link></Button>
            </div>
            {saved && isDraft && !isDirty && <p role="status" className="text-sm font-semibold">Draft saved.</p>}
            {published && <p role="status" className="text-sm font-semibold">Test published.</p>}
        </form>
    );
    return (
        <EditorTabs answerKey={<AnswerKey questions={answerKeyQuestions}/>}>
            {form}
            <QuestionList testId={id} questions={questions} onChange={changeQuestion} stageChanges={isDraft}
                          onMove={(from, to) => { setSaved(false); move(from, to); }}
                          disabled={isSubmitting} onStatementDirtyChange={setStatementDirty}
                          canAddQuestion={() => maximumScore(savedQuestions.current.values()) < MAX_SCORE}
                          isIncomplete={question => isDraft && (question.options.length < 2 || !question.answerId)}
                          renderGrading={(question, disabled, index) => (
                              <>
                                  <p className="break-words">{question.text}</p>
                                  <QuestionScore form={formId} disabled={disabled}
                                                 field={register(`questions.${index}.score`, scoreRules)}
                                                 error={errors.questions?.[index]?.score?.message}/>
                              </>
                          )}
                          renderOptions={(question, disabled) => (
                              <AnswerOptionsEditor value={question} disabled={disabled}
                                                   onChange={change => changeOptions(question, change)}/>
                          )}/>
        </EditorTabs>
    );
}
