"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { type ApiError, toApiError } from "@/api/apiError";
import { SubjectService } from "@/api/subjectApi";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyFieldErrors } from "@/lib/applyFieldErrors";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

const fields = ["name", "description"] as const;
type Details = { name: string; description: string };

const LIST_PATH = "/admin/subjects";
const NAME_IN_USE = "A subject with this name already exists";

type Props =
    | { mode: "create"; details?: undefined; id?: undefined }
    | { mode: "edit"; id: string; details: Details };

/** Create or edit a subject's details (FE-ADM-04); archiving belongs to FE-ADM-06. */
export function SubjectForm({ mode, id, details = { name: "", description: "" } }: Props) {
    const router = useRouter();
    const redirectOnError = useApiErrorRedirect();
    const [error, setApiError] = useState<ApiError | null>(null);
    const retryIn = useRetryCountdown(error);
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
        useForm<Details>({ defaultValues: details });

    async function save(values: Details) {
        setApiError(null);
        const subject = { name: values.name.trim(), description: values.description.trim() };
        try {
            const subjects = new SubjectService(clientAuthProvider());
            if (mode === "create") {
                await subjects.createSubject(subject);
            } else if (subject.name !== details.name || subject.description !== details.description) {
                await subjects.updateSubject(id, subject);
            }
            router.push(LIST_PATH);
            router.refresh();
        } catch (failure) {
            const apiError = toApiError(failure);
            if (redirectOnError(apiError)) return;
            // The backend answers 409 Conflict when another subject already has this name.
            if (apiError.status === 409) {
                setError("name", { type: "server", message: NAME_IN_USE }, { shouldFocus: true });
                return;
            }
            applyFieldErrors(apiError, setError, fields);
            setApiError(apiError);
        }
    }

    const submitLabel = mode === "create" ? "Create subject" : "Save changes";
    return (
        <form aria-label={mode === "create" ? "New subject" : "Edit subject"} noValidate onSubmit={handleSubmit(save)}
              className="grid min-w-0 max-w-2xl gap-5">
            <FormError error={error} shownFields={fields}/>
            <fieldset disabled={isSubmitting} className="grid min-w-0 gap-5">
                <div className="grid gap-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" required maxLength={255} autoComplete="off" aria-invalid={Boolean(errors.name)}
                           aria-describedby={errors.name ? "name-error" : undefined}
                           {...register("name", {
                               validate: value => value.trim() !== "" || "Enter the subject's name",
                           })}/>
                    {errors.name && <p id="name-error" className="text-sm text-danger-text">{errors.name.message}</p>}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" rows={4} maxLength={500} aria-invalid={Boolean(errors.description)}
                              aria-describedby={errors.description ? "description-error" : "description-hint"}
                              {...register("description", {
                                  maxLength: { value: 500, message: "Use 500 characters or fewer" },
                              })}/>
                    {errors.description
                        ? <p id="description-error" className="text-sm text-danger-text">{errors.description.message}</p>
                        : <p id="description-hint" className="text-sm text-text-2">Optional, up to 500 characters.</p>}
                </div>
            </fieldset>
            <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={isSubmitting || retryIn > 0}>
                    {isSubmitting ? "Saving…" : submitLabel}
                </Button>
                <Button variant="outline" asChild><Link href={LIST_PATH}>Cancel</Link></Button>
            </div>
        </form>
    );
}
