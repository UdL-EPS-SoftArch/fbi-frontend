"use client";

import { useId, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { QuestionRow } from "@/types/question";

export const MAX_SCORE = 2_147_483_647;

export function maximumScore(questions: Iterable<QuestionRow>) {
    let total = 0;
    for (const question of questions) {
        if (!question.annulled) total += question.score;
    }
    return total;
}

export function isValidScore(score: number) {
    return Number.isInteger(score) && score >= 0 && score <= MAX_SCORE;
}

export const scoreRules = {
    valueAsNumber: true,
    validate: (score: number) => isValidScore(score) || "Enter a non-negative whole number up to 2,147,483,647.",
};

export function MaximumScore({ scores }: { scores: number[] }) {
    const total = scores.reduce((sum, score) => sum + score, 0);
    const validScores = scores.every(isValidScore);
    const valid = validScores && total <= MAX_SCORE;
    const [lastTotal, setLastTotal] = useState(valid ? total : 0);
    if (valid && total !== lastTotal) setLastTotal(total);

    return (
        <div>
            <p className="font-semibold" aria-live="polite">Maximum score: {valid ? total : lastTotal}</p>
            {validScores && total > MAX_SCORE && (
                <p role="alert" className="text-sm text-danger-text">The maximum score must be 2,147,483,647 or less.</p>
            )}
        </div>
    );
}

type Props = {
    field: UseFormRegisterReturn;
    error?: string;
    form?: string;
    disabled?: boolean;
};

export function QuestionScore({ field, error, form, disabled }: Props) {
    const id = useId();
    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>Score</Label>
            <Input id={id} type="number" min={0} max={MAX_SCORE} step={1} className="w-full max-w-36"
                   form={form} disabled={disabled} aria-invalid={Boolean(error)}
                   aria-describedby={error ? `${id}-error` : undefined} {...field}/>
            {error && <p id={`${id}-error`} className="text-sm text-danger-text">{error}</p>}
        </div>
    );
}
