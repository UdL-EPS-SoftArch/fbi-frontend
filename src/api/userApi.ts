import { ApiError } from "./apiError";
import { getHal, mergeHal, mergeHalArray, patchHal, postHal } from "./halClient";
import { anonymousAuthProvider, type AuthProvider } from "@/lib/authProvider";
import type { PublicProfile } from "@/types/publicProfile";
import { User } from "@/types/user";

export type Registration = {
    username: string;
    email: string;
    password: string;
    acceptTerms: boolean;
    /** Page of this site to open after the first login (kept by the backend until then). */
    returnTo?: string;
};

/** Where to send the user after logging in (US-AUT-05). */
export type SessionDestination = { redirectTo: string; notice?: string };
/** The only fields a user may change in the profile; the backend rejects role, scores, history and badges. */
export type ProfileChanges = {
    username?: string;
    fullName?: string | null;
    bio?: string | null;
    /** A base64 data URI of a JPG, PNG or WebP image of at most 2 MB, or `null` to remove it. */
    profilePicture?: string | null;
};

export async function registerUser(registration: Registration): Promise<void> {
    await postHal('/users', registration, anonymousAuthProvider);
}

/** Deletes the logged-in user's account (US-EST-48): 400 for a wrong password, 409 for the last administrator. */
export async function deleteAccount(password: string, authProvider: AuthProvider): Promise<void> {
    try {
        await postHal('/account-deletions', { password }, authProvider);
    } catch (error) {
        // A packaged backend does not send the reason of these two answers, so the status says it.
        if (error instanceof ApiError && error.status === 400) {
            throw new ApiError({ status: 400, message: "The password is incorrect" });
        }
        if (error instanceof ApiError && error.status === 409) {
            throw new ApiError({ status: 409, message: "The last administrator cannot delete their account" });
        }
        throw error;
    }
}

/** Asks for a new verification link; the answer does not say whether the account exists. */
export async function requestEmailVerification(email: string): Promise<void> {
    await postHal('/email-verification-requests', { email }, anonymousAuthProvider);
}

export async function verifyEmail(token: string): Promise<void> {
    await postHal('/email-verifications', { token }, anonymousAuthProvider);
}

export class UsersService {
    constructor(private authProvider: AuthProvider) {
    }

    async getUsers(): Promise<User[]> {
        const resource = await getHal('/users', this.authProvider);
        const embedded = resource.embeddedArray('users') || [];
        return mergeHalArray<User>(embedded);
    }

    async getUserById(id: string): Promise<User> {
        const resource = await getHal(`/users/${id}`, this.authProvider);
        return mergeHal<User>(resource);
    }

    /** Public: a student's public profile (FE-COM-08); 404 for anyone else. */
    async getPublicProfile(username: string): Promise<PublicProfile> {
        const query = new URLSearchParams({ username });
        const resource = await getHal(`/users/search/publicProfile?${query}`, this.authProvider);
        return resource.original() as unknown as PublicProfile;
    }

    /**
     * Asks the backend where to go after logging in: the requested page or, when none is given, the
     * one saved at registration. A page that no longer exists comes back as the home page plus a notice.
     */
    async getSessionDestination(returnTo: string | null): Promise<SessionDestination> {
        const query = returnTo === null ? "" : `?returnTo=${encodeURIComponent(returnTo)}`;
        const session = await postHal(`/sessions${query}`, {}, this.authProvider);
        const { redirectTo, notice } = session as unknown as Partial<SessionDestination>;
        return { redirectTo: redirectTo ?? "/", notice };
    }
    /** Saves the changes of the user's own profile; a name already in use is answered with 409. */
    async updateProfile(uri: string, changes: ProfileChanges): Promise<void> {
        await patchHal(uri, changes, this.authProvider);
    }

    async getCurrentUser(): Promise<User|null> {
        if (!await this.authProvider.getAuth()) {
            return null;
        }
        const resource = await getHal('/identity', this.authProvider);
        return mergeHal<User>(resource);
    }
}
