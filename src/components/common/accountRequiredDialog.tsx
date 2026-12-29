"use client";

import Link from "next/link";
import type { VariantProps } from "class-variance-authority";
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
import { ACCOUNT_REQUIRED_MESSAGE, loginPath, registerPath } from "@/lib/returnTo";

type Props = {
    /** Label of the button a visitor clicks, e.g. "Take test". */
    actionLabel: string;
    /** Page to come back to after logging in. */
    returnTo: string;
    /** Look of the trigger button; the dialog is the same everywhere. */
    variant?: VariantProps<typeof buttonVariants>["variant"];
    size?: VariantProps<typeof buttonVariants>["size"];
};

/**
 * Shown to a visitor who tries a restricted action: explains that an account is required and
 * offers "Log in" (back to `returnTo`) and "Register" (FE-AUT-04).
 */
export function AccountRequiredDialog({ actionLabel, returnTo, variant = "highlight", size = "lg" }: Props) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant={variant} size={size} className="w-fit">{actionLabel}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Account required</DialogTitle>
                    <DialogDescription>
                        {ACCOUNT_REQUIRED_MESSAGE}. Log in or create a free account, then come back here.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-4 sm:gap-4">
                    <Link href={loginPath(returnTo)} className={buttonVariants({ variant: "primary" })}>
                        Log in
                    </Link>
                    <Link href={registerPath(returnTo)} className={buttonVariants({ variant: "secondary" })}>
<<<<<<< HEAD
=======
                    <Link href="/register" className={buttonVariants({ variant: "secondary" })}>
>>>>>>> c2ee9cf0835e9fe4b32f456f73129b6e662a5392
                        Register
                    </Link>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
