"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/api/apiError";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { EmptyState } from "@/components/common/emptyState";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { TakeAttemptView, TakeTestView } from "@/lib/mappers/takeTest";
import { cn } from "@/lib/utils";
import { saveAnswer, startAttempt, submitAttempt } from "./actions";

type SaveState = { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string };

const WITHDRAWN_MESSAGE =
    "This test has been withdrawn. You can still submit it, but the result won't count unless the test is published again.";

type Props = { testId: string; test: TakeTestView; attempt: TakeAttemptView | null };

export function TakeTest({ testId, test, attempt }: Props) {
    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-8">
            <header className="flex flex-col gap-3">
                <p className="w-fit bg-edge px-2 py-1 font-pixel text-[0.625rem] uppercase tracking-[1px] text-yellow-arcade">
                    {test.typeLabel}
                </p>
                <h1 className="break-words">{test.title}</h1>
            </header>
            {test.questions.length === 0
                ? <EmptyState title="This test has no questions"/>
                : attempt
                    ? <Attempt test={test} attempt={attempt}/>
                    : <StartPanel testId={testId} questionCount={test.questions.length}/>}
        </main>
    );
}

/** Shown until an attempt exists: opening the page never creates one, the button does. */
function StartPanel({ testId, questionCount }: { testId: string; questionCount: number }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    function start() {
        setError(null);
        startTransition(async () => {
            const result = await startAttempt(testId);
            if (result.ok) router.refresh();
            else setError(result.message);
        });
    }

    return (
        <section aria-label="Start the test" className="px-dim flex flex-col gap-4 bg-surface-1 p-5">
            <p>{questionCount} questions. Your answers are saved as you go.</p>
            <Button variant="highlight" size="lg" className="w-fit" onClick={start} disabled={pending}>
                {pending ? "Starting…" : "Start"}
            </Button>
            {error && <p role="alert" className="text-danger-text">{error}</p>}
        </section>
    );
}

function Attempt({ test, attempt }: { test: TakeTestView; attempt: TakeAttemptView }) {
    const prefix = useId();
    const questions = test.questions;
    const router = useRouter();
    const [current, setCurrent] = useState(0);
    const [confirming, setConfirming] = useState(false);
    const [selected, setSelected] = useState<Record<string, string>>(() =>
        Object.fromEntries(Object.entries(attempt.answers).map(([question, answer]) => [question, answer.optionId])));
    const [saved, setSaved] = useState<Record<string, string>>(() =>
        Object.fromEntries(Object.entries(attempt.answers).map(([question, answer]) => [question, answer.answerId])));
    const [states, setStates] = useState<Record<string, SaveState>>({});
    const [withdrawn, setWithdrawn] = useState(attempt.withdrawn);

    // Saves of one question run one after another, so a change never overtakes the first save.
    const queues = useRef<Record<string, Promise<void>>>({});
    const answerIds = useRef<Record<string, string>>({ ...saved });
    // The option stored on the server, shown again when a change is refused.
    const savedOptions = useRef<Record<string, string>>({ ...selected });
    const latest = useRef<Record<string, number>>({});

    function save(questionId: string, optionId: string) {
        const request = (latest.current[questionId] ?? 0) + 1;
        latest.current[questionId] = request;
        setStates(previous => ({ ...previous, [questionId]: { kind: "saving" } }));

        const previous = queues.current[questionId] ?? Promise.resolve();
        queues.current[questionId] = previous.then(async () => {
            const result = await saveAnswer({
                attemptId: attempt.id, questionId, optionId, answerId: answerIds.current[questionId] ?? null,
            }).catch(() => ({ ok: false as const, message: "Something went wrong. Please try again.", withdrawn: false }));
            if (result.ok) {
                answerIds.current[questionId] = result.answerId;
                savedOptions.current[questionId] = optionId;
                setSaved(previous => ({ ...previous, [questionId]: result.answerId }));
            }
            if (result.withdrawn) {
                setWithdrawn(true);
                // Nothing was stored: show the answer the server still has.
                const stored = savedOptions.current[questionId];
                setSelected(previous => {
                    const next = { ...previous };
                    if (stored === undefined) delete next[questionId];
                    else next[questionId] = stored;
                    return next;
                });
            }
            // Only the newest choice decides what the indicator says.
            if (latest.current[questionId] !== request) return;
            setStates(previous => ({
                ...previous,
                [questionId]: result.ok ? { kind: "saved" } : { kind: "error", message: result.message },
            }));
        });
    }

    async function submit() {
        // Answers still being saved are stored first, so the grade includes them.
        await Promise.all(Object.values(queues.current));
        const result = await submitAttempt(attempt.id);
        if (!result.ok) throw new ApiError({ status: 409, message: result.message });
        router.push(`/attempts/${attempt.id}`);
        // Keeps "Submitting…" on screen until the results page replaces this one.
        await new Promise(() => {});
    }

    function choose(questionId: string, optionId: string) {
        setSelected(previous => ({ ...previous, [questionId]: optionId }));
        save(questionId, optionId);
    }

    const question = questions[current];
    const total = questions.length;
    const answered = questions.filter(item => saved[item.id] !== undefined).length;
    const progress = `${answered} of ${total} answered`;
    const headingId = `${prefix}-heading`;
    const textId = `${prefix}-text`;
    const state = states[question.id];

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
                        const isAnswered = saved[item.id] !== undefined;
                        return (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    onClick={() => setCurrent(index)}
                                    aria-current={index === current ? "step" : undefined}
                                    aria-label={`Question ${index + 1}, ${isAnswered ? "answered" : "unanswered"}`}
                                    className={cn(
                                        "grid size-11 place-items-center font-pixel text-xs tabular-nums",
                                        isAnswered ? "bg-green-arcade text-ink-dark" : "bg-edge text-foreground",
                                        index === current && "outline-4 outline-offset-2 outline-cyan-arcade",
                                    )}
                                >
                                    {index + 1}
                                </button>
                            </li>
                        );
                    })}
                </ol>
            </nav>

            <section aria-labelledby={headingId} className="px-dim flex flex-col gap-4 bg-surface-1 p-5">
                <h2 id={headingId}>Question {current + 1} of {total}</h2>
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

                <div className="flex min-h-11 flex-wrap items-center gap-3">
                    <p role="status" className={cn("font-mono text-base", state?.kind === "error" && "text-danger-text")}>
                        {state?.kind === "saving" && "Saving…"}
                        {state?.kind === "saved" && "Saved"}
                        {state?.kind === "error" && (withdrawn ? "Not saved" : "Not saved – retry")}
                    </p>
                    {state?.kind === "error" && <span className="text-sm text-text-2">{state.message}</span>}
                    {state?.kind === "error" && !withdrawn && (
                        <>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => save(question.id, selected[question.id])}
                            >
                                Retry
                            </Button>
                        </>
                    )}
                </div>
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
