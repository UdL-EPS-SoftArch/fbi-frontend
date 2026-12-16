"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/api/apiError";
import { EmptyState } from "@/components/common/emptyState";
import { QuestionForm, TakeLayout } from "@/components/test-taking";
import { buttonVariants } from "@/components/ui/button";
import type { TakeTestView } from "@/lib/mappers/takeTest";
import { gradePreview } from "./actions";

export function PreviewTest({ id, view, editor, incomplete, isCustomDraft }: {
    id: string;
    view: TakeTestView;
    editor: string;
    incomplete: string[];
    isCustomDraft: boolean;
}) {
    const [selected, setSelected] = useState<Record<string, string>>({});
    const [score, setScore] = useState<number | null>(null);

    async function submit() {
        const answers = Object.entries(selected).map(([questionId, optionId]) => ({
            questionId: Number(questionId),
            selectedOptionId: Number(optionId),
        }));
        const result = await gradePreview(id, answers);
        if (!result.ok) throw new ApiError({ status: 400, message: result.message });
        setScore(result.score);
    }

    return (
        <TakeLayout test={view} banner={(
            <section aria-label="Preview" className="flex flex-wrap items-center justify-between gap-3 border-2 border-yellow-arcade bg-card p-4">
                <div>
                    <p className="font-semibold text-yellow-arcade">Preview</p>
                    <p>This run stays out of your history and the leaderboards.</p>
                </div>
                {isCustomDraft
                    ? <a href={editor} className={buttonVariants({ variant: "outline" })}>Back to editor</a>
                    : <Link href={editor} className={buttonVariants({ variant: "outline" })}>Back to editor</Link>}
            </section>
        )}>
            {score !== null ? (
                <section aria-labelledby="preview-result" aria-live="polite" className="px-dim grid gap-3 bg-surface-1 p-5">
                    <h2 id="preview-result">Preview result</h2>
                    <p className="font-mono text-3xl tabular-nums">{score} {score === 1 ? "point" : "points"}</p>
                </section>
            ) : view.questions.length > 0 ? (
                <QuestionForm test={view} selected={selected} recorded={selected} incomplete={incomplete}
                    choose={(questionId, optionId) => setSelected(previous => ({ ...previous, [questionId]: optionId }))}
                    submit={submit}/>
            ) : <EmptyState title="This test has no questions"/>}
        </TakeLayout>
    );
}
