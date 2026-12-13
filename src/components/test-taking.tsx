"use client";

import { useId, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { TakeTestView } from "@/lib/mappers/takeTest";
import { cn } from "@/lib/utils";

const WITHDRAWN_MESSAGE =
    "This test has been withdrawn. You can still submit it, but the result won't count unless the test is published again.";

export function TakeLayout({ test, banner, children }: {
    test: TakeTestView;
    banner?: ReactNode;
    children: ReactNode;
}) {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-8">
            <header className="flex flex-col gap-3">
                <p className="w-fit bg-edge px-2 py-1 font-pixel text-[0.625rem] uppercase tracking-[1px] text-yellow-arcade">
                    {test.typeLabel}
                </p>
                <h1 className="break-words">{test.title}</h1>
            </header>
            {banner}
            {children}
        </main>
    );
}

type QuestionFormProps = {
    test: TakeTestView;
    selected: Record<string, string>;
    recorded: Record<string, string>;
    choose: (questionId: string, optionId: string) => void;
    submit: () => Promise<void>;
    incomplete?: string[];
    withdrawn?: boolean;
    answerStatus?: (questionId: string) => ReactNode;
};

export function QuestionForm({
    test, selected, recorded, choose, submit, incomplete, withdrawn, answerStatus,
}: QuestionFormProps) {
    const prefix = useId();
    const [current, setCurrent] = useState(0);
    const [confirming, setConfirming] = useState(false);
    const questions = test.questions;
    const question = questions[current];
    const total = questions.length;
    const answered = questions.filter(item => recorded[item.id] !== undefined).length;
    const progress = `${answered} of ${total} answered`;
    const headingId = `${prefix}-heading`;
    const textId = `${prefix}-text`;

    return (
        <div className="flex flex-col gap-6">
            {withdrawn && (
                <p role="alert" className="border-4 border-yellow-arcade bg-card p-3">{WITHDRAWN_MESSAGE}</p>
            )}

            <div className="flex flex-col gap-2">
                <p className="font-mono text-base tabular-nums text-text-2">{progress}</p>
                <div
                    role="progressbar"
                    aria-label={progress}
                    aria-valuemin={0}
                    aria-valuemax={total}
                    aria-valuenow={answered}
                    className="h-4 w-full bg-edge"
                >
                    <div className="h-full bg-green-arcade" style={{ width: `${(answered / total) * 100}%` }}/>
                </div>
            </div>

            <nav aria-label="Questions">
                <ol className="flex flex-wrap gap-2">
                    {questions.map((item, index) => {
                        const isAnswered = recorded[item.id] !== undefined;
                        const isIncomplete = incomplete?.includes(item.id);
                        return (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    onClick={() => setCurrent(index)}
                                    aria-current={index === current ? "step" : undefined}
                                    aria-label={`Question ${index + 1}, ${isAnswered ? "answered" : "unanswered"}${isIncomplete ? ", incomplete" : ""}`}
                                    className={cn(
                                        "grid size-11 place-items-center font-pixel text-xs tabular-nums",
                                        isAnswered ? "bg-green-arcade text-ink-dark" : "bg-edge text-foreground",
                                        isIncomplete && "border-2 border-yellow-arcade",
                                        index === current && "outline-4 outline-offset-2 outline-cyan-arcade",
                                    )}
                                >
                                    {index + 1}{isIncomplete && <span aria-hidden="true">!</span>}
                                </button>
                            </li>
                        );
                    })}
                </ol>
            </nav>

            <section aria-labelledby={headingId} className={cn("px-dim flex flex-col gap-4 bg-surface-1 p-5",
                incomplete?.includes(question.id) && "border-4 border-yellow-arcade")}>
                <h2 id={headingId}>Question {current + 1} of {total}</h2>
                {incomplete?.includes(question.id) && <p className="font-semibold text-yellow-arcade">Incomplete question</p>}
                <p id={textId} className="text-2xl break-words">{question.text}</p>
                <RadioGroup
                    aria-labelledby={textId}
                    disabled={withdrawn}
                    value={selected[question.id] ?? ""}
                    onValueChange={optionId => choose(question.id, optionId)}
                >
                    {question.options.map((option, optionIndex) => {
                        const optionId = `${prefix}-q${current}-o${optionIndex}`;
                        return (
                            <div key={option.id} className="flex items-center gap-3">
                                <RadioGroupItem id={optionId} value={option.id}/>
                                <Label htmlFor={optionId} className="break-words text-xl">{option.text}</Label>
                            </div>
                        );
                    })}
                </RadioGroup>

                {answerStatus?.(question.id)}
            </section>

            <div className="flex justify-between gap-4">
                <Button variant="outline" onClick={() => setCurrent(current - 1)} disabled={current === 0}>
                    Previous
                </Button>
                <Button variant="primary" onClick={() => setCurrent(current + 1)} disabled={current === total - 1}>
                    Next
                </Button>
            </div>

            <Button variant="highlight" size="lg" className="w-fit self-end" onClick={() => setConfirming(true)}>
                Submit
            </Button>
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="Submit this test?"
                itemName={test.title}
                impact={`${answered} answered, ${total - answered} unanswered. Unanswered questions score zero.`}
                confirmLabel="Confirm"
                pendingLabel="Submitting…"
                onConfirm={submit}
            />
        </div>
    );
}
