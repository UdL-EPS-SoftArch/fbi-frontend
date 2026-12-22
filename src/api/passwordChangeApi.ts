import { postHal } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";

/** Changing the password of the logged-in user (US-AUT-08). */
export class PasswordChangeService {
    constructor(private authProvider: AuthProvider) {
    }

    /** The backend answers 400 when the current password is wrong or the new one is not acceptable. */
    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
        await postHal("/password-changes", { currentPassword, newPassword }, this.authProvider);
    }
}
