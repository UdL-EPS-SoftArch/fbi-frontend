"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError, toApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import { clientAuthProvider } from "@/lib/authProvider";
import { DIFFICULTIES, MAX_TAGS, splitTags, validateTags } from "@/lib/testMetadata";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { useRetryCountdown } from "@/lib/useRetryCountdown";
import type { TestDifficulty } from "@/types/test";

type Fields = {
    title: string;
    subject: string;
    description: string;
    difficulty: "" | TestDifficulty;
    tags: string;
};

const fields = ["title", "subject", "description", "difficulty", "tags"] as const;
const selectClass = "min-h-11 w-full min-w-0 border border-input bg-card px-3 text-foreground aria-invalid:border-destructive";
const maxDescriptionLength = 500;

export function NewCustomTestForm({ subjects }: { subjects: { name: string; uri: string }[] }) {
    const router = useRouter();
    const redirectOnError = useApiErrorRedirect();
    const [error, setApiError] = useState<ApiError | null>(null);
    const posting = useRef(false);
    const retryIn = useRetryCountdown(error);
    const { register, handleSubmit, setError, formState: { errors, isSubmitting, isSubmitSuccessful } } = useForm<Fields>({
        defaultValues: { title: "", subject: "", description: "", difficulty: "", tags: "" },
    });
    const busy = isSubmitting || isSubmitSuccessful;
    const noSubjects = subjects.length === 0;

    async function create(values: Fields) {
        if (posting.current || noSubjects || retryIn > 0) return;
        posting.current = true;
        setApiError(null);
        try {
            const tags = splitTags(values.tags);
            const test = await new TestService(clientAuthProvider()).createCustomTest({
                title: values.title.trim(),
                subject: values.subject,
                description: values.description.trim() || undefined,
                difficulty: values.difficulty || undefined,
                tags: tags.length ? tags : undefined,
            });
            const id = (test.link("self")?.href ?? test.uri)?.match(/\/tests\/(\d+)\/?$/)?.[1];
            if (!id) throw new ApiError({ status: 502, code: "INVALID_TEST_LINK" });
            router.push(`/my-tests/${id}/edit`);
        } catch (failure) {
            posting.current = false;
            const apiError = toApiError(failure);
            if (redirectOnError(apiError)) return;
            applyFieldErrors(apiError, setError, fields);
            setApiError(apiError);
            throw apiError;
        }
    }

    function fieldState(field: keyof Fields, hint?: string) {
        return {
            id: field,
            "aria-invalid": Boolean(errors[field]),
            "aria-describedby": [errors[field] && `${field}-error`, hint].filter(Boolean).join(" ") || undefined,
        };
    }

    function fieldError(field: keyof Fields) {
        return errors[field] && <p id={`${field}-error`} className="text-sm text-danger-text">{errors[field]?.message}</p>;
    }

    return (
        <form aria-labelledby="new-custom-test" className="grid min-w-0 gap-5" noValidate
              onSubmit={event => void handleSubmit(create)(event).catch(() => undefined)}>
            {noSubjects && <p role="status" className="text-text-2">No active subjects are available.</p>}
            <fieldset disabled={busy || noSubjects} className="grid min-w-0 gap-5">
                <div className="grid gap-2">
                    <Label htmlFor="title">Title</Label>
                    <Input {...fieldState("title")} required className="min-h-11"
                           {...register("title", { validate: value => Boolean(value.trim()) || "Enter a title." })}/>
                    {fieldError("title")}
                </div>
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="subject">Subject</Label>
                    <select {...fieldState("subject")} required className={selectClass}
                            {...register("subject", { required: "Choose a subject." })}>
                        <option value="">Choose a subject</option>
                        {subjects.map(({ name, uri }) => <option key={uri} value={uri}>{name}</option>)}
                    </select>
                    {fieldError("subject")}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea {...fieldState("description")} maxLength={maxDescriptionLength} rows={3}
                              {...register("description", {
                                  maxLength: { value: maxDescriptionLength, message: "Use at most 500 characters." },
                              })}/>
                    {fieldError("description")}
                </div>
                <div className="grid min-w-0 gap-5 sm:grid-cols-3">
                    <div className="grid min-w-0 content-start gap-2">
                        <Label htmlFor="difficulty">Difficulty</Label>
                        <select {...fieldState("difficulty")} className={selectClass} {...register("difficulty")}>
                            <option value="">Not set</option>
                            {DIFFICULTIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                        </select>
                        {fieldError("difficulty")}
                    </div>
                    <div className="grid min-w-0 gap-2 sm:col-span-2">
                        <Label htmlFor="tags">Tags</Label>
                        <Input {...fieldState("tags", "tags-hint")} className="min-h-11" placeholder="joins, sql"
                               {...register("tags", { validate: validateTags })}/>
                        <p id="tags-hint" className="text-sm text-text-2">Separate tags with commas, up to {MAX_TAGS}.</p>
                        {fieldError("tags")}
                    </div>
                </div>
            </fieldset>
            <FormError error={error} shownFields={fields}/>
            <Button type="submit" className="justify-self-start" disabled={busy || noSubjects || retryIn > 0}>
                {busy ? "Creating…" : "Create draft"}
            </Button>
        </form>
    );
}
