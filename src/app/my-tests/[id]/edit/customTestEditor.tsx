"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { type ApiError, toApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { Button } from "@/components/ui/button";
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

type Props = {
    id: string;
    details: Details;
    subjectChoices: { uri: string; name: string; archived: boolean }[];
    submittedAttemptCount: number;
};

export function CustomTestEditor({ id, details, subjectChoices, submittedAttemptCount }: Props) {
    const router = useRouter();
    const redirectOnError = useApiErrorRedirect();
    const [error, setApiError] = useState<ApiError | null>(null);
    const retryIn = useRetryCountdown(error);
    const { register, handleSubmit, setError, setFocus, formState: { errors, isSubmitting } } =
        useForm<Details>({ defaultValues: details });
    const detailPath = `/tests/${id}`;
    const failures = error?.publicationRequirements?.filter(requirement => !requirement.passed) ?? [];

    async function save(values: Details) {
        setApiError(null);
        const changes: Partial<Details> = {};
        for (const field of fields) {
            if (values[field] !== details[field]) changes[field] = values[field];
        }

        try {
            if (Object.keys(changes).length > 0) {
                await new TestService(clientAuthProvider()).updateTest(id, changes);
            }
            router.replace(detailPath);
            router.refresh();
        } catch (failure) {
            const apiError = toApiError(failure);
            if (redirectOnError(apiError)) return;
            applyFieldErrors(apiError, setError, fields);
            setApiError(apiError);
        }
    }

    return (
        <form aria-labelledby="custom-test-editor" noValidate onSubmit={handleSubmit(save)}
              className="grid min-w-0 gap-5">
            {submittedAttemptCount > 0 && (
                <p className="border-l-4 border-yellow-arcade bg-surface-1 p-4 text-yellow-arcade">
                    {submittedAttemptCount === 1
                        ? "1 attempt exists; past scores won't change"
                        : `${submittedAttemptCount} attempts exist; past scores won't change`}
                </p>
            )}
            {failures.length > 0 ? (
                <section aria-label="Publication checklist" className="grid gap-2 border-2 border-primary bg-surface-1 p-4">
                    <h2 className="text-base">Publication checklist</h2>
                    <ul className="list-disc space-y-1 pl-5 text-danger-text">
                        {failures.map((requirement, index) => {
                            const field = fields.find(field => field === requirement.target?.field);
                            return (
                                <li key={`${requirement.code}-${index}`}>
                                    {field ? (
                                        <a href={`#${field}`} className="underline underline-offset-4" onClick={event => {
                                            event.preventDefault();
                                            setFocus(field);
                                        }}>
                                            {requirement.message}
                                        </a>
                                    ) : requirement.message}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ) : <FormError error={error} shownFields={fields}/>}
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
                <Button type="submit" disabled={isSubmitting || retryIn > 0}>Save changes</Button>
                <Button variant="outline" asChild><Link href={detailPath}>Cancel</Link></Button>
            </div>
        </form>
    );
}
