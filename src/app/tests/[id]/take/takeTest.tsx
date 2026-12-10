"use client";

import { useId } from "react";
import { EmptyState } from "@/components/common/emptyState";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { TakeTestView } from "@/lib/mappers/takeTest";

export function TakeTest({ test }: { test: TakeTestView }) {
    const prefix = useId();

    return (
        <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-8">
            <p className="text-sm font-medium text-muted-foreground">{test.typeLabel}</p>
            <h1 className="mb-2 text-2xl font-semibold break-words">{test.title}</h1>
            <p className="mb-8 text-sm text-muted-foreground">Your answers are not saved yet.</p>

            {test.questions.length === 0 && <EmptyState title="This test has no questions"/>}

            <ol className="grid gap-8">
                {test.questions.map((question, index) => {
                    const headingId = `${prefix}-q${index}`;
                    return (
                        <li key={question.id}>
                            <h2 id={headingId} className="mb-3 font-terminal text-2xl break-words">
                                {index + 1}. {question.text}
                            </h2>
                            <RadioGroup aria-labelledby={headingId}>
                                {question.options.map((option, optionIndex) => {
                                    const optionId = `${headingId}-o${optionIndex}`;
                                    return (
                                        <div key={option.id} className="flex items-center gap-2">
                                            <RadioGroupItem id={optionId} value={option.id}/>
                                            <Label htmlFor={optionId} className="break-words">{option.text}</Label>
                                        </div>
                                    );
                                })}
                            </RadioGroup>
                        </li>
                    );
                })}
            </ol>
        </main>
    );
}
