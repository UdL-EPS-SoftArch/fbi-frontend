import type { Metadata } from "next";
import { requireAdmin } from "@/lib/guards";
import { SubjectForm } from "../subjectForm";

export const metadata: Metadata = { title: "New subject" };

export default async function NewSubjectPage() {
    await requireAdmin();
    return (
        <div className="grid min-w-0 gap-6">
            <h1>New subject</h1>
            <SubjectForm mode="create"/>
        </div>
    );
}
