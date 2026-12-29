"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { toApiError } from "@/api/apiError";
import { UsersService } from "@/api/userApi";
import { clientAuthProvider } from "@/lib/authProvider";
import { clearCredentials } from "@/lib/credentials";
import { User } from "@/types/user";

type AuthContextType = {
    user: User | null;
    setUser: (u: User | null) => void;
    /** True until the stored credentials (if any) have been checked against `/identity`. */
    loading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children, }: Readonly<{ children: React.ReactNode; }>) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    // Restores the session after a reload from the stored credentials.
    useEffect(() => {
        let active = true;
        const auth = clientAuthProvider();

        async function restoreSession() {
            const stored = await auth.getAuth();
            if (stored) {
                try {
                    const current = await new UsersService(auth).getCurrentUser();
                    if (active) setUser(current ?? null);
                } catch (error) {
                    // Rejected credentials are cleared, unless a newer login has replaced them meanwhile.
                    // Any other failure (network, 5xx) keeps them so a later reload can still restore the session.
                    if (toApiError(error).status === 401 && await auth.getAuth() === stored) {
                        clearCredentials();
                    }
                    if (active) setUser(null);
                }
            }
            if (active) setLoading(false);
        }

        restoreSession();
        return () => {
            active = false;
        };
    }, []);

    // A page restored from the browser's back/forward memory keeps the data it had, so one of a user who has
    // logged out since would still be on screen. Reloading it makes the server check the session again.
    useEffect(() => {
        function reloadIfRestored(event: PageTransitionEvent) {
            if (event.persisted) window.location.reload();
        }
        window.addEventListener("pageshow", reloadIfRestored);
        return () => window.removeEventListener("pageshow", reloadIfRestored);
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be inside AuthProvider");
    return ctx;
}
