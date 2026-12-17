import type { AnswerOptionService } from "@/api/answerOptionApi";
import { ApiError } from "@/api/apiError";
import { readPages } from "@/api/halService";
import { getOptionEditVersion } from "@/lib/optionEditVersion";

export type EditorOption = { id: string; text: string };
export type EditorOptions = { options: EditorOption[]; answerId: string };

type OptionWrite =
    | { kind: "add" | "edit"; id: string; text: string }
    | { kind: "remove"; id: string };

export type OptionChange = OptionWrite | { kind: "select"; id: string };

export type OptionDraft = {
    saved: EditorOptions;
    writes: OptionWrite[];
    createdIds: Map<string, string>;
};

export function stageOptionChange(drafts: Map<string, OptionDraft>, question: EditorOptions & { id: string }, change: OptionChange) {
    let draft = drafts.get(question.id);
    if (!draft) {
        draft = { saved: { options: question.options, answerId: question.answerId }, writes: [], createdIds: new Map() };
        drafts.set(question.id, draft);
    }
    if (change.kind !== "select") draft.writes.push(change);
    return applyOptionChange(question, change);
}

function applyOptionChange(current: EditorOptions, change: OptionChange): EditorOptions {
    if (change.kind === "select") return { options: current.options, answerId: change.id };
    if (change.kind === "add") {
        return { options: [...current.options, { id: change.id, text: change.text }], answerId: current.answerId };
    }
    if (change.kind === "edit") {
        return {
            options: current.options.map(option => option.id === change.id ? { ...option, text: change.text } : option),
            answerId: current.answerId,
        };
    }
    return {
        options: current.options.filter(option => option.id !== change.id),
        answerId: current.answerId === change.id ? "" : current.answerId,
    };
}

export async function readEditorOptions(questionId: string, service: AnswerOptionService): Promise<EditorOptions> {
    const options: EditorOption[] = [];
    let answerId = "";
    for await (const items of readPages(page => service.getAnswerKey(`/questions/${questionId}`, { page, size: 50 }))) {
        for (const option of items) {
            if (typeof option.isCorrect !== "boolean") throw new ApiError({ status: 502 });
            const id = option.link("self").href.split("/").at(-1)!;
            options.push({ id, text: option.optionText });
            if (option.isCorrect) answerId = id;
        }
    }
    return { options, answerId };
}

function requireSameOptions(saved: EditorOptions, latest: EditorOptions) {
    if (latest.answerId !== saved.answerId || latest.options.length !== saved.options.length ||
        latest.options.some((option, index) => option.id !== saved.options[index].id || option.text !== saved.options[index].text)) {
        throw new ApiError({ status: 409, message: "Another editor changed these answer options. Reload the test." });
    }
}

async function optionVersion(saved: EditorOptions, id: string) {
    const option = saved.options.find(option => option.id === id);
    if (!option) throw new ApiError({ status: 409 });
    const version = await getOptionEditVersion(id, option.text);
    if (!version.ok) throw new ApiError(version);
    return version.etag;
}

export async function saveEditorOptions(
    service: AnswerOptionService, questionId: string, draft: OptionDraft, selectedId: string,
): Promise<EditorOptions> {
    requireSameOptions(draft.saved, await readEditorOptions(questionId, service));

    // Each HAL write commits independently. Advance the saved state after each response so a retry resumes here.
    while (draft.writes.length > 0) {
        const [write] = draft.writes;
        if (write.kind === "add") {
            const created = await service.createAnswerOption({
                question: `/questions/${questionId}`, optionText: write.text, isCorrect: false,
            });
            const id = created.link("self").href.split("/").at(-1)!;
            draft.createdIds.set(write.id, id);
            draft.saved = applyOptionChange(draft.saved, { ...write, id });
        } else {
            const id = draft.createdIds.get(write.id) ?? write.id;
            const etag = await optionVersion(draft.saved, id);
            if (write.kind === "edit") await service.updateAnswerOption(id, { optionText: write.text }, etag);
            else await service.deleteAnswerOption(id, etag);
            draft.saved = applyOptionChange(draft.saved, { ...write, id });
        }
        draft.writes.shift();
    }

    const answerId = draft.createdIds.get(selectedId) ?? selectedId;
    if (answerId && answerId !== draft.saved.answerId) {
        const etag = await optionVersion(draft.saved, answerId);
        requireSameOptions(draft.saved, await readEditorOptions(questionId, service));
        await service.updateAnswerOption(answerId, { isCorrect: true }, etag);
        draft.saved = { ...draft.saved, answerId };
    }
    return draft.saved;
}
