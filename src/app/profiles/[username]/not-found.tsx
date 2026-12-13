import Link from "next/link";
import { StatusPage } from "@/app/components/statusPage";

/** Administrators, suspended and deleted accounts and unknown usernames have no public profile. */
export default function ProfileNotFound() {
    return (
        <StatusPage title="Profile not found" message="There is no public profile with this username.">
            <Link href="/" className="text-cyan-arcade underline">Go to the home page</Link>
        </StatusPage>
    );
}
