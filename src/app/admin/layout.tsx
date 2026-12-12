import type { ReactNode } from "react";
import { ReportService } from "@/api/reportApi";
import { serverAuthProvider } from "@/lib/authProvider";
import { requireAdmin } from "@/lib/guards";
import { hasAuditLog } from "./auditLog";
import { adminSections } from "./sections";
import { AdminSidebar } from "./sidebar";

export default async function AdministrationLayout({ children }: { children: ReactNode }) {
    await requireAdmin();

    const reports = new ReportService(serverAuthProvider);
    const [counts, auditAvailable] = await Promise.all([reports.getPendingCounts(), hasAuditLog()]);
    const sections = adminSections
        .filter(({ slug }) => slug !== "audit-log" || auditAvailable)
        .map(section => ({
            slug: section.slug,
            label: section.label,
            count: "counter" in section ? counts[section.counter] : undefined,
        }));

    return (
        <div className="mx-auto grid w-full max-w-[1240px] gap-6 px-4 py-8 md:grid-cols-[15rem_minmax(0,1fr)] md:px-6 md:py-12">
            <main className="min-w-0 md:col-start-2 md:row-start-1">{children}</main>
            <AdminSidebar sections={sections}/>
        </div>
    );
}
