import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getOptionalUser } from "@/lib/guards";
import { loginPath } from "@/lib/returnTo";
import { cn } from "@/lib/utils";
import { InfoList, InfoPage, InfoSection } from "../infoPage";

export const metadata: Metadata = { title: "Report a Problem" };

/** Explains the process to everyone; only logged-in users get the link to the form (FE-EST-33). */
export default async function ReportAProblemPage() {
    const user = await getOptionalUser();

    return (
        <InfoPage
            title="Report a Problem"
            intro="Something is not working as it should? Tell us and an administrator will look into it."
        >
            <InfoSection id="what-to-report" title="What to report">
                <InfoList>
                    <li>An error in the platform, such as a page that does not load.</li>
                    <li>A problem with your account.</li>
                    <li>Anything else about how the platform works.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="what-happens-next" title="What happens next">
                <ol className="list-decimal space-y-2 pl-6">
                    <li>Choose a reason and describe what you were doing and what happened.</li>
                    <li>You get a reference number for your report.</li>
                    <li>An administrator reviews it, and you are notified when it is resolved or dismissed.</li>
                </ol>
            </InfoSection>

            <InfoSection id="send-a-report" title="Send a report">
                {!user && <p>You need an account to send a report, so that we can tell you the outcome.</p>}
                <Link
                    href={user ? "/report-a-problem/new" : loginPath("/report-a-problem")}
                    className={cn(buttonVariants(), "w-fit")}
                >
                    {user ? "Report a problem" : "Log in to report"}
                </Link>
            </InfoSection>
        </InfoPage>
    );
}
