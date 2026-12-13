import { postHal } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";

// Recovery is for people who cannot log in: stored credentials are never sent, because the backend
// answers 401 to wrong ones even on a public endpoint.
const anonymous: AuthProvider = { getAuth: async () => null };

/** Password recovery (US-AUT-03). An expired, used or unknown token is answered with 410. */
export class PasswordResetService {
    /** The answer is the same whether or not an account uses the email. */
    async requestLink(email: string): Promise<void> {
        await postHal("/password-reset-requests", { email }, anonymous);
    }

    /** Checks a link without using it up. */
    async validateToken(token: string): Promise<void> {
        await postHal("/password-reset-validations", { token }, anonymous);
    }

    async changePassword(token: string, newPassword: string): Promise<void> {
        await postHal("/password-reset-confirmations", { token, newPassword }, anonymous);
    }
}
