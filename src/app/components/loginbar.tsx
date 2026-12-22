"use client";

import Link from "next/link";
import { useAuth } from "@/app/components/authentication";
import { canLeaveForLogout } from "@/lib/useUnsavedDraftWarning";
import { clearCredentials } from "@/lib/credentials";
import { Button, buttonVariants } from "@/components/ui/button";
import { AvatarSprite } from "@/components/sprites/avatarSprite";
import { cn } from "@/lib/utils";

export default function Loginbar() {
    // The session itself is restored by AuthProvider; this only shows the result.
    const {user, loading, setUser} = useAuth();

    function logout() {
        if (!canLeaveForLogout()) return;
        clearCredentials();
        setUser(null);
        // A full page load, so that nothing of the session survives in memory
        // (React state or pages kept by the router).
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intended full load
        window.location.assign("/");
    }

    // Avoids flashing the visitor buttons at a logged-in user while the session is restored.
    if (loading) {
        return <div className="h-13" aria-hidden="true"/>;
    }

    if (user) {
        return (
            <div className="flex flex-wrap items-center gap-3">
                <Link href={user.uri ?? `/users/${user.username}`}
                      className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "max-w-full normal-case")}>
                    <AvatarSprite/>
                    <span className="truncate">{user.username ?? "User"}</span>
                </Link>
                <Button type="button" variant="secondary" size="sm" onClick={logout}>
                    Log out
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-wrap items-center gap-3">
            <Link href="/login" className={buttonVariants({ variant: "secondary", size: "sm" })}>Login</Link>
            <Link href="/users/register" className={buttonVariants({ variant: "primary", size: "sm" })}>Register</Link>
        </div>
    )

}
