import { safeReturnTo } from "@/lib/returnTo";
import { VerifyEmailForm } from "./verify-email-form";

const first = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default async function VerifyEmailPage({
    searchParams,
}: {
    searchParams: Promise<{ token?: string | string[]; returnTo?: string | string[] }>;
}) {
    const { token, returnTo } = await searchParams;
    const page = first(returnTo);

    return <VerifyEmailForm token={first(token)} returnTo={page === undefined ? null : safeReturnTo(page)} />;
}
