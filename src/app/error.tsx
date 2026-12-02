"use client";

import { GENERIC_ERROR_MESSAGE } from "@/api/apiError";
import { StatusPage } from "@/app/components/statusPage";
import { Button } from "@/components/ui/button";

/** Unexpected failures. The thrown error is deliberately not displayed. */
export default function ErrorPage({ retry }: Readonly<{ error: unknown; retry: () => void }>) {
    return (
        <StatusPage title="Error" message={GENERIC_ERROR_MESSAGE}>
            <Button type="button" onClick={() => retry()}>Try again</Button>
        </StatusPage>
    );
}
