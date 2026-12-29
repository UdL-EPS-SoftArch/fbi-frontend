"use client";

import { useEffect } from "react";
import Link from "next/link";
import type { PublicationRequirement } from "@/api/apiError";

function targetId(rule: PublicationRequirement, fieldPrefix: string) {
    const target = rule.target;
    if (target?.type === "QUESTION" && target.uri) return `question-${target.uri.split("/").at(-1)}`;
    if (target?.field === "questions" || target?.field === "maxScore") return "questions";
    if (target?.field === "title" || target?.field === "subject" || target?.field === "description") {
        return fieldPrefix + target.field;
    }
    return "publication-check";
}

function focusTarget(id: string) {
    const element = document.getElementById(id);
    if (!element) return;
    element.scrollIntoView({ block: "center" });
    element.focus({ preventScroll: true });
}

export function usePublicationTarget() {
    useEffect(() => {
        if (window.location.hash) {
            const id = decodeURIComponent(window.location.hash.slice(1));
            const frame = requestAnimationFrame(() => focusTarget(id));
            return () => cancelAnimationFrame(frame);
        }
    }, []);
}

export function PublicationChecklist({ requirements, editorPath, fieldPrefix = "" }: {
    requirements: PublicationRequirement[];
    editorPath?: string;
    fieldPrefix?: string;
}) {
    return (
        <section aria-label="Publication checklist" className="grid min-w-0 gap-3 border-2 border-primary bg-surface-1 p-4">
            <h2 className="text-base">Publication checklist</h2>
            <p role="status" className="text-sm">{requirements.filter(rule => rule.passed).length} of {requirements.length} rules passed</p>
            <ul className="grid min-w-0 gap-2" role="list">
                {requirements.map((rule, index) => {
                    const id = targetId(rule, fieldPrefix);
                    return (
                        <li key={`${rule.code}-${index}`} className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 break-words border-b border-edge pb-2 text-sm">
                            <span className={rule.passed ? "font-semibold text-foreground" : "font-semibold text-danger-text"}>
                                {rule.passed ? "Passed" : "Failed"}
                            </span>
                            {rule.passed ? <span>{rule.message}</span> : (
                                <Link href={`${editorPath ?? ""}#${id}`} className="min-w-0 underline underline-offset-4 text-danger-text"
                                      onClick={editorPath ? undefined : event => {
                                          event.preventDefault();
                                          focusTarget(id);
                                      }}>
                                    {rule.message}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
