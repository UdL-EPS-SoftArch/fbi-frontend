import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ApiError } from "@/api/apiError";

/** Shows the backend's field errors next to the matching `react-hook-form` fields. */
export function applyFieldErrors<T extends FieldValues>(
    error: ApiError, setError: UseFormSetError<T>, fields: readonly Path<T>[],
): void {
    fields
        .filter(field => error.fieldErrors[field])
        .forEach((field, index) => setError(
            field, { type: "server", message: error.fieldErrors[field] }, { shouldFocus: index === 0 }));
}
