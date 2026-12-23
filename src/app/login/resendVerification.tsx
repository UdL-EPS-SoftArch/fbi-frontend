"use client";

import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { toApiError, type ApiError } from "@/api/apiError";
import { requestEmailVerification } from "@/api/userApi";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type FormValues = { email: string };

/**
 * Asks for a new verification link. The backend needs the email, which a visitor who logged in
 * with a username has not typed yet, so it is asked for (and prefilled when it is already known).
 */
export function ResendVerification({ identifier }: { identifier: string }) {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
        defaultValues: { email: identifier.includes("@") ? identifier.trim() : "" },
    });
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [sent, setSent] = useState(false);
    const secondsLeft = useRetryCountdown(apiError);

    const onSubmit: SubmitHandler<FormValues> = async ({ email }) => {
        setApiError(null);
        try {
            await requestEmailVerification(email.trim());
            setSent(true);
        } catch (error) {
            setApiError(toApiError(error));
        }
    };

    if (sent) {
        return <p role="status">If that address belongs to an unverified account, we sent it a new link.</p>;
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
            <FormError error={apiError} onRetry={handleSubmit(onSubmit)}/>
            <p className="text-muted-foreground">Open the link we emailed you, or ask for a new one.</p>
            <div>
                <Label htmlFor="resend-email">Email for the new link</Label>
                <Input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    {...register("email", {
                        required: "Email is required",
                        pattern: { value: /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/, message: "Enter a valid email address" },
                    })}
                />
                {errors.email && <p role="alert" className="text-sm text-danger-text mt-1">{errors.email.message}</p>}
            </div>
            <Button type="submit" variant="secondary" disabled={isSubmitting || secondsLeft > 0}>
                {isSubmitting ? "Sending…" : "Resend link"}
            </Button>
        </form>
    );
}
