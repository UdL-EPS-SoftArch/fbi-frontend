"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { type ApiError, toApiError } from "@/api/apiError";
import { TestService } from "@/api/testApi";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { clientAuthProvider } from "@/lib/authProvider";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { applyDetailErrors, DETAIL_FIELDS, OfficialTestDetailsFields } from "../officialTestDetailsFields";
import { detailsPayload, type OfficialTestDetails, type SubjectChoice } from "../testDetails";

type Props = { subjectChoices: SubjectChoice[]; subject: string };

/** Creates an official draft (US-ADM-08) and opens it in the editor. */
export function NewOfficialTestForm({ subjectChoices, subject }: Props) {
    const router = useRouter();
    const redirectOnError = useApiErrorRedirect();
    const [error, setApiError] = useState<ApiError | null>(null);
    const form = useForm<{ details: OfficialTestDetails }>({
        defaultValues: {
            details: { title: "", description: "", subject, year: "", source: "", difficulty: "", tags: "" },
        },
    });
    const { handleSubmit, setError, formState: { isSubmitting, isSubmitSuccessful } } = form;

    async function create({ details }: { details: OfficialTestDetails }) {
        setApiError(null);
        try {
            const test = await new TestService(clientAuthProvider())
                .createTest({ ...detailsPayload(details), testType: "OFFICIAL" });
            const id = test.link("self").href.split("/").at(-1);
            router.push(`/admin/official-tests/${id}/edit`);
        } catch (failure) {
            const apiError = toApiError(failure);
            if (redirectOnError(apiError)) return;
            applyDetailErrors(apiError, setError);
            setApiError(apiError);
            throw apiError; // keeps the form usable: no "submit successful" state
        }
    }

    return (
        <FormProvider {...form}>
            <form aria-labelledby="new-official-test" className="grid min-w-0 gap-5" noValidate
                  onSubmit={event => void handleSubmit(create)(event).catch(() => undefined)}>
                <fieldset className="grid min-w-0 gap-5" disabled={isSubmitting || isSubmitSuccessful}>
                    <OfficialTestDetailsFields idPrefix="new-test" subjectChoices={subjectChoices}/>
                </fieldset>
                <FormError error={error} shownFields={DETAIL_FIELDS}/>
                <Button type="submit" className="justify-self-start" disabled={isSubmitting || isSubmitSuccessful}>
                    {isSubmitting || isSubmitSuccessful ? "Creating…" : "Create draft"}
                </Button>
            </form>
        </FormProvider>
    );
}
