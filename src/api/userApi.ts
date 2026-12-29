import { getHal, mergeHal, mergeHalArray, postHal } from "./halClient";
import { anonymousAuthProvider, type AuthProvider } from "@/lib/authProvider";
import type { PublicProfile } from "@/types/publicProfile";
import { User } from "@/types/user";

export type Registration = {
    username: string;
    email: string;
    password: string;
    acceptTerms: boolean;
};

export async function registerUser(registration: Registration): Promise<void> {
    await postHal('/users', registration, anonymousAuthProvider);
}

/** Deletes the logged-in user's account (US-EST-48): 400 for a wrong password, 409 for the last administrator. */
export async function deleteAccount(password: string, authProvider: AuthProvider): Promise<void> {
    await postHal('/account-deletions', { password }, authProvider);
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

    async getCurrentUser(): Promise<User|null> {
        if (!await this.authProvider.getAuth()) {
            return null;
        }
        const resource = await getHal('/identity', this.authProvider);
        return mergeHal<User>(resource);
    }
}
