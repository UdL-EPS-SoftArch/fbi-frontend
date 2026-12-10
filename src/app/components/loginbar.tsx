"use client";

import Link from "next/link";
import { useAuth } from "@/app/components/authentication";
import { clearCredentials } from "@/lib/credentials";
import { Avatar } from "@/components/ui/avatar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-solid-svg-icons";

export default function Loginbar() {
    // The session itself is restored by AuthProvider; this only shows the result.
    const {user, loading} = useAuth();

    function logout() {
        clearCredentials();
        // A full page load, so that nothing of the session survives in memory
        // (React state or pages kept by the router).
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intended full load
        window.location.assign("/");
    }

    // Avoids flashing the visitor buttons at a logged-in user while the session is restored.
    if (loading) {
        return <div className="h-9" aria-hidden="true"/>;
    }

    if (user) {
        return (
            <div className="flex items-center gap-5">
                <div className="flex items-center gap-2">
                    <Avatar className="rounded-lg flex items-center justify-center bg-gray-200">
                        <FontAwesomeIcon icon={faUser} className="h-4 w-4"/>
                    </Avatar>
                    <Link href={user.uri ?? `/users/${user.username}`}
                          className="text-blue-600 text-md font-medium"> {user.username ?? "User"} </Link>
                </div>
                <button
                    onClick={logout}
                    className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                >
                    Logout
                </button>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <Link href="/login"
                  className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"> Login </Link>
            <Link href="/users/register"
                  className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"> Register </Link>
        </div>
    )

}
