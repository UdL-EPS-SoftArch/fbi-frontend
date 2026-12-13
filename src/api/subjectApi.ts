import type { AuthProvider } from "@/lib/authProvider";
import type { PageParams, PageResult } from "@/types/page";
import type { Subject, SubjectEntity } from "@/types/subject";
import { HalService } from "./halService";

export class SubjectService extends HalService<Subject> {
    constructor(authProvider: AuthProvider) {
        super(authProvider, "subjects");
    }

    getSubjects(params?: PageParams): Promise<PageResult<Subject>> { return this.list(params); }
    getSubjectById(id: string): Promise<Subject> { return this.getById(id); }
    createSubject(subject: SubjectEntity): Promise<Subject> { return this.create(subject); }
    updateSubject(subject: Subject | string, changes: Partial<SubjectEntity>): Promise<Subject> {
        return this.update(subject, changes);
    }
    replaceSubject(subject: Subject | string, payload: SubjectEntity): Promise<Subject> {
        return this.replace(subject, payload);
    }
    deleteSubject(subject: Subject | string): Promise<void> { return this.remove(subject); }

    // Backend searches
    getSubjectsByName(name: string): Promise<PageResult<Subject>> {
        return this.search("findByName", { name });
    }
    searchSubjects(text: string): Promise<PageResult<Subject>> {
        return this.search("findByNameContainingIgnoreCase", { text });
    }
}
