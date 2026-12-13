import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/guards";
import { hasAuditLog } from "../auditLog";
import { adminSections } from "../sections";

export default async function AdministrationSectionPage({ params }: { params: Promise<{ section: string }> }) {
    await requireAdmin();
    const { section } = await params;
    const destination = adminSections.find(({ slug }) => slug === section);
    if (!destination || (destination.slug === "audit-log" && !await hasAuditLog())) notFound();

    return <h1>{destination.label}</h1>;
}
