import { requireAdmin } from "@/lib/guards";

export default async function AdministrationPage() {
    await requireAdmin();
    return <h1>Administration</h1>;
}
