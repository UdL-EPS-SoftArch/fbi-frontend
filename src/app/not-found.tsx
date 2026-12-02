import Link from "next/link";
import { StatusPage } from "@/app/components/statusPage";

export default function NotFound() {
    return (
        <StatusPage title="Page not found" message="We could not find what you were looking for.">
            <Link href="/" className="text-blue-600 underline">Go to the home page</Link>
        </StatusPage>
    );
}
