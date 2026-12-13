import type { User } from "@/types/user";

// fbi-API grants ROLE_STUDENT and ROLE_ADMIN. ROLE_USER is the spring-template name for the same
// "logged-in user" role, kept so the frontend also works against that backend.
export const ROLE_STUDENT = "ROLE_STUDENT";
export const ROLE_USER = "ROLE_USER";
export const ROLE_ADMIN = "ROLE_ADMIN";

export function hasRole(user: User | null, role: string): boolean {
    return user?.authorities?.some(({ authority }) => authority === role) ?? false;
}

export function isAdmin(user: User | null): boolean {
    return hasRole(user, ROLE_ADMIN);
}

/** Administrators can also use the student features, so they count as students too. */
export function isStudent(user: User | null): boolean {
    return hasRole(user, ROLE_STUDENT) || hasRole(user, ROLE_USER) || isAdmin(user);
}
