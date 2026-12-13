import { cache } from "react";
import { getHal } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";

export const hasAuditLog = cache(async () => {
    const root = await getHal("/", serverAuthProvider);
    return Boolean(root.link("auditEntries"));
});
