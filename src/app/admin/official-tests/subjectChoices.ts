import { readPages } from "@/api/halService";
import { SubjectService } from "@/api/subjectApi";
import { serverAuthProvider } from "@/lib/authProvider";
import type { Subject } from "@/types/subject";
import type { SubjectChoice } from "./testDetails";

function uriOf(subject: Subject) {
    return subject.uri ?? subject.link("self").href;
}

/**
 * Active subjects, sorted by name. Archived subjects take no new tests, so they are only offered
 * when the test already belongs to one (`current`).
 */
export async function loadSubjectChoices(current?: Subject): Promise<SubjectChoice[]> {
    const subjects = new SubjectService(serverAuthProvider);
    const currentUri = current ? uriOf(current) : undefined;
    const choices: SubjectChoice[] = [];
    for await (const page of readPages(page => subjects.getSubjects({ page, size: 100, sort: ["name,asc"] }))) {
        for (const item of page) {
            const uri = uriOf(item);
            if (item.active !== false || uri === currentUri) {
                choices.push({ uri, name: item.name, archived: item.active === false });
            }
        }
    }
    if (current && !choices.some(choice => choice.uri === currentUri)) {
        choices.push({ uri: currentUri!, name: current.name, archived: current.active === false });
    }
    return choices;
}
