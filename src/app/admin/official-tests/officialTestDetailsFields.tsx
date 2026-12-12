"use client";

import type { ReactNode } from "react";
import { useFormContext, type UseFormSetError } from "react-hook-form";
import type { ApiError } from "@/api/apiError";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    DIFFICULTIES,
    MAX_SOURCE_LENGTH,
    MAX_TAG_LENGTH,
    MAX_TAGS,
    splitTags,
    type OfficialTestDetails,
    type SubjectChoice,
} from "./testDetails";

type Props = {
    /** Prefix for the element ids, unique on the page. */
    idPrefix: string;
    subjectChoices: SubjectChoice[];
    /** A test with recorded results keeps its subject: its results count in that subject's leaderboard. */
    subjectLocked?: boolean;
};

const selectClass = "min-h-11 w-full min-w-0 border border-input bg-card px-3 text-foreground";

/** Title, description, subject, year, source, difficulty and tags of an official test (US-ADM-08). */
export function OfficialTestDetailsFields({ idPrefix, subjectChoices, subjectLocked = false }: Props) {
    const { register, getValues, formState: { errors } } = useFormContext<{ details: OfficialTestDetails }>();
    const fieldErrors = errors.details ?? {};
    const id = (name: keyof OfficialTestDetails) => `${idPrefix}-${name}`;
    const described = (name: keyof OfficialTestDetails, extra?: string) =>
        [fieldErrors[name] ? `${id(name)}-error` : undefined, extra].filter(Boolean).join(" ") || undefined;
    const error = (name: keyof OfficialTestDetails): ReactNode => fieldErrors[name] && (
        <p id={`${id(name)}-error`} className="text-sm text-danger-text">{fieldErrors[name]?.message}</p>
    );
    const lockedSubject = subjectChoices.find(choice => choice.uri === getValues("details.subject"));

    return (
        <>
            <div className="grid gap-2">
                <Label htmlFor={id("title")}>Title</Label>
                <Input id={id("title")} aria-invalid={Boolean(fieldErrors.title)} aria-describedby={described("title")}
                       {...register("details.title", { validate: value => !!value.trim() || "Enter a title." })}/>
                {error("title")}
            </div>
            <div className="grid gap-2">
                <Label htmlFor={id("description")}>Description</Label>
                <Textarea id={id("description")} maxLength={500} {...register("details.description")}/>
            </div>
            <div className="grid min-w-0 gap-2">
                <Label htmlFor={id("subject")}>Subject</Label>
                {subjectLocked ? (
                    <>
                        {/* Not registered: the form keeps the stored subject. */}
                        <Input id={id("subject")} readOnly value={lockedSubject?.name ?? ""}
                               aria-describedby={`${id("subject")}-locked`}/>
                        <p id={`${id("subject")}-locked`} className="text-sm text-text-2">
                            The subject can&apos;t change: this test has recorded results, which count in its subject&apos;s leaderboard.
                        </p>
                    </>
                ) : (
                    <select id={id("subject")} className={selectClass} aria-invalid={Boolean(fieldErrors.subject)}
                            aria-describedby={described("subject")}
                            {...register("details.subject", { required: "Choose a subject." })}>
                        <option value="">Choose a subject</option>
                        {subjectChoices.map(subject => (
                            <option key={subject.uri} value={subject.uri}>
                                {subject.name}{subject.archived ? " (archived)" : ""}
                            </option>
                        ))}
                    </select>
                )}
                {error("subject")}
            </div>
            <div className="grid max-w-36 gap-2">
                <Label htmlFor={id("year")}>Year</Label>
                <Input id={id("year")} type="number" inputMode="numeric" min={1} max={9999} step={1}
                       aria-invalid={Boolean(fieldErrors.year)} aria-describedby={described("year")}
                       {...register("details.year", {
                           validate: value => /^\d{1,4}$/.test(value.trim()) && Number(value) > 0 || "Enter the year of the exam.",
                       })}/>
                {error("year")}
            </div>
            <div className="grid gap-2">
                <Label htmlFor={id("source")}>Source</Label>
                <Input id={id("source")} placeholder="Final exam, June 2025" aria-invalid={Boolean(fieldErrors.source)}
                       aria-describedby={described("source")}
                       {...register("details.source", {
                           validate: value => value.trim().length <= MAX_SOURCE_LENGTH
                               || `The source can have at most ${MAX_SOURCE_LENGTH} characters.`,
                       })}/>
                {error("source")}
            </div>
            <div className="grid min-w-0 gap-2 sm:max-w-xs">
                <Label htmlFor={id("difficulty")}>Difficulty</Label>
                <select id={id("difficulty")} className={selectClass} {...register("details.difficulty")}>
                    <option value="">Not set</option>
                    {DIFFICULTIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
            </div>
            <div className="grid gap-2">
                <Label htmlFor={id("tags")}>Tags</Label>
                <Input id={id("tags")} placeholder="joins, sql" aria-invalid={Boolean(fieldErrors.tags)}
                       aria-describedby={described("tags", `${id("tags")}-hint`)}
                       {...register("details.tags", {
                           validate: value => {
                               const tags = splitTags(value);
                               if (tags.length > MAX_TAGS) return `Use at most ${MAX_TAGS} tags.`;
                               if (tags.some(tag => tag.length > MAX_TAG_LENGTH)) {
                                   return `Each tag can have at most ${MAX_TAG_LENGTH} characters.`;
                               }
                               return true;
                           },
                       })}/>
                <p id={`${id("tags")}-hint`} className="text-sm text-text-2">
                    Separate tags with commas, up to {MAX_TAGS}.
                </p>
                {error("tags")}
            </div>
        </>
    );
}

export const DETAIL_FIELDS = ["title", "description", "subject", "year", "source", "difficulty", "tags"] as const;

/** Shows the backend's field errors (keyed by entity field) next to the matching detail fields. */
export function applyDetailErrors(
    error: ApiError, setError: UseFormSetError<{ details: OfficialTestDetails }>,
): void {
    DETAIL_FIELDS
        .filter(field => error.fieldErrors[field])
        .forEach((field, index) => setError(
            `details.${field}`, { type: "server", message: error.fieldErrors[field] }, { shouldFocus: index === 0 }));
}
