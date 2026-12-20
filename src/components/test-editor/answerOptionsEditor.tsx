"use client";

import { useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EditorOption, EditorOptions, OptionChange } from "@/lib/editorOptions";

type Props = {
    value: EditorOptions;
    disabled?: boolean;
    onChange: (change: OptionChange) => void;
};

const normalize = (text: string) => text.trim().toLowerCase();
const MAX_OPTIONS = 6;

export function AnswerOptionsEditor({ value, disabled, onChange }: Props) {
    const fieldId = useId();
    const [editor, setEditor] = useState<{ option?: EditorOption } | null>(null);
    const trigger = useRef<HTMLButtonElement | null>(null);
    const addButton = useRef<HTMLButtonElement | null>(null);
    const { register, reset, handleSubmit, formState: { errors } } = useForm<{ text: string }>({
        defaultValues: { text: "" },
    });
    const error = errors.text?.message;
    const atLimit = value.options.length >= MAX_OPTIONS;

    function start(button: HTMLButtonElement, option?: EditorOption) {
        trigger.current = button;
        reset({ text: option?.text ?? "" });
        setEditor({ option });
    }

    return (
        <fieldset disabled={disabled} className="grid min-w-0 gap-2">
            <legend className="mb-2 font-semibold">Correct answer</legend>
            {value.options.map(option => {
                const radioId = `${fieldId}-${option.id}`;
                return (
                    <div key={option.id} className="grid min-w-0 items-center gap-2 border border-edge p-2
                                                    sm:grid-cols-[minmax(0,1fr)_auto]">
                        <div className="flex min-w-0 items-start gap-2">
                            <input id={radioId} type="radio" name={fieldId} value={option.id}
                                   checked={value.answerId === option.id}
                                   onChange={() => onChange({ kind: "select", id: option.id })}
                                   className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"/>
                            <Label htmlFor={radioId} className="min-w-0 [overflow-wrap:anywhere] leading-5">
                                {option.text}
                            </Label>
                        </div>
                        <div className="flex flex-wrap gap-1">
                            <Button type="button" size="sm" variant="ghost" aria-label={`Edit option: ${option.text}`}
                                    onClick={event => start(event.currentTarget, option)}>Edit</Button>
                            <Button type="button" size="sm" variant="ghost" aria-label={`Remove option: ${option.text}`}
                                    onClick={() => {
                                        onChange({ kind: "remove", id: option.id });
                                        addButton.current?.focus();
                                    }}>Remove</Button>
                        </div>
                    </div>
                );
            })}
            <div className="flex flex-wrap items-center gap-2">
                <Button ref={addButton} type="button" size="sm" variant="outline" aria-disabled={atLimit}
                        aria-describedby={atLimit ? `${fieldId}-limit` : undefined}
                        onClick={event => { if (!atLimit) start(event.currentTarget); }}>Add option</Button>
                {atLimit && <p id={`${fieldId}-limit`} className="text-sm">Up to six options per question</p>}
            </div>
            <Dialog open={editor !== null} onOpenChange={open => { if (!open) setEditor(null); }}>
                <DialogContent onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }}>
                    <DialogHeader>
                        <DialogTitle>{editor?.option ? "Edit option" : "Add option"}</DialogTitle>
                        <DialogDescription>Enter the answer option students will see.</DialogDescription>
                    </DialogHeader>
                    <form aria-label="Answer option" noValidate className="grid min-w-0 gap-4" onSubmit={event => {
                        event.stopPropagation();
                        void handleSubmit(({ text }) => {
                            if (!editor || disabled) return;
                            onChange(editor.option
                                ? { kind: "edit", id: editor.option.id, text: text.trim() }
                                : { kind: "add", id: crypto.randomUUID(), text: text.trim() });
                            setEditor(null);
                        })(event);
                    }}>
                        <div className="grid min-w-0 gap-2">
                            <Label htmlFor={fieldId}>Option text</Label>
                            <Input id={fieldId} required maxLength={2000}
                                   aria-invalid={Boolean(error)} aria-describedby={error ? `${fieldId}-error` : undefined}
                                   {...register("text", {
                                       validate: text => {
                                           if (!text.trim()) return "Enter an answer option";
                                           return !value.options.some(option => option.id !== editor?.option?.id &&
                                               normalize(option.text) === normalize(text)) || "Duplicate answer option";
                                       },
                                   })}/>
                            {error && <p id={`${fieldId}-error`} className="text-sm text-danger-text">{error}</p>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" disabled={disabled}>Save option</Button>
                            <Button type="button" variant="outline" onClick={() => setEditor(null)}>Cancel</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </fieldset>
    );
}
