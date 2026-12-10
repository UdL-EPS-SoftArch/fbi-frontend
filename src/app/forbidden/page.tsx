import Link from "next/link";
import { StatusPage } from "@/app/components/statusPage";

export default function ForbiddenPage() {
    return (
        <StatusPage title="Not authorized" message="Your account does not have permission to see this page.">
            <Link href="/" className="text-cyan-arcade underline">Go to the home page</Link>
        </StatusPage>
    );
}
