import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubjectService } from "@/api/subjectApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { loadOnServer } from "@/lib/loadOnServer";
import { SubjectForm } from "../../subjectForm";

export const metadata: Metadata = { title: "Edit subject" };

export default async function EditSubjectPage({ params }: { params: Promise<{ id: string }> }) {
    await requireAdmin();
    const { id } = await params;
    if (!/^\d{1,18}$/.test(id)) notFound();

    const result = await loadOnServer(`/admin/subjects/${id}/edit`, async () => {
        const subject = await new SubjectService(serverAuthProvider).getSubjectById(id);
        return { name: subject.name, description: subject.description ?? "" };
    });
    if (!result.ok) return result.fallback;

    return (
        <div className="grid min-w-0 gap-6">
            <h1>Edit subject</h1>
            <SubjectForm mode="edit" id={id} details={result.data}/>
        </div>
    );
}
