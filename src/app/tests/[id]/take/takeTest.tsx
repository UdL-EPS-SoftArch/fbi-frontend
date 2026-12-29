"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/api/apiError";
import { EmptyState } from "@/components/common/emptyState";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { QuestionForm, TakeLayout } from "@/components/test-taking";
import type { RetakeView, TakeAttemptView, TakeTestView } from "@/lib/mappers/takeTest";
import { cn } from "@/lib/utils";
import { saveAnswer, startAttempt, submitAttempt } from "./actions";

type SaveState = { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string };

type Props = { testId: string; test: TakeTestView; attempt: TakeAttemptView | null; retake: RetakeView | null };

export function TakeTest({ testId, test, attempt, retake }: Props) {
    return (
        <TakeLayout test={test} banner={test.typeLabel === "Official test" && attempt?.validation && <ValidationNote/>}>
            {test.questions.length === 0
                ? <EmptyState title="This test has no questions"/>
                : attempt
                    ? <Attempt test={test} attempt={attempt}/>
                    : <StartPanel testId={testId} questionCount={test.questions.length} retake={retake}/>}
        </TakeLayout>
    );
}

/** Administrators' attempts never compete with students (FE-ADM-15). */
function ValidationNote() {
    return (
        <p role="note" aria-label="Attempt type" className="px-dim w-fit bg-surface-1 px-4 py-3 text-xl">
            Validation – not competitive
        </p>
    );
}

/** Shown until an attempt exists: opening the page never creates one, the button does. */
function StartPanel({ testId, questionCount, retake }: {
    testId: string;
    questionCount: number;
    retake: RetakeView | null;
}) {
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
            {retake?.official ? (
                <OfficialRetakeDialog retake={retake} pending={pending} onStart={start}/>
            ) : (
                <Button variant="highlight" size="lg" className="w-fit" onClick={start} disabled={pending}>
                    {pending ? "Starting…" : retake ? "Retake" : "Start"}
                </Button>
            )}
            {error && <p role="alert" className="text-danger-text">{error}</p>}
        </section>
    );
}

/** A retake of an official test is practice: say so before it starts (FE-EST-49, fbi-API#211). */
function OfficialRetakeDialog({ retake, pending, onStart }: { retake: RetakeView; pending: boolean; onStart: () => void }) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="highlight" size="lg" className="w-fit" disabled={pending}>
                    {pending ? "Starting…" : "Retake"}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>This retake is practice</DialogTitle>
                    <DialogDescription>
                        Only your first attempt counts for the leaderboard.{" "}
                        {retake.leaderboardScore === null
                            ? "A retake never changes your leaderboard score."
                            : `Your leaderboard score stays at ${retake.leaderboardScore} / ${retake.maxScore}, the score of your first attempt.`}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-4 sm:gap-4">
                    <DialogClose asChild>
                        <Button variant="primary" onClick={onStart}>Start retake</Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function Attempt({ test, attempt }: { test: TakeTestView; attempt: TakeAttemptView }) {
    const router = useRouter();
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

    function answerStatus(questionId: string) {
        const state = states[questionId];
        return (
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
                            onClick={() => save(questionId, selected[questionId])}
                        >
                            Retry
                        </Button>
                    </>
                )}
            </div>
        );
    }

    return (
        <QuestionForm test={test} selected={selected} recorded={saved} choose={choose}
            submit={submit} withdrawn={withdrawn} answerStatus={answerStatus}/>
    );
}
