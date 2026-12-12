"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { loginPath } from "@/lib/returnTo";

type Props = {
    /** Label of the button a visitor clicks, e.g. "Take test". */
    actionLabel: string;
    /** Page to come back to after logging in. */
    returnTo: string;
};

/**
 * Shown to a visitor who tries a restricted action: explains that an account is required and
 * offers "Log in" (back to `returnTo`) and "Register" (FE-AUT-04).
 */
export function AccountRequiredDialog({ actionLabel, returnTo }: Props) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="highlight" size="lg" className="w-fit">{actionLabel}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Account required</DialogTitle>
                    <DialogDescription>
                        You need an account to continue. Log in or create a free account, then come back here.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-4 sm:gap-4">
                    <Link href={loginPath(returnTo)} className={buttonVariants({ variant: "primary" })}>
                        Log in
                    </Link>
                    <Link href="/users/register" className={buttonVariants({ variant: "secondary" })}>
                        Register
                    </Link>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
