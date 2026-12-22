/**
 * The password rules of the backend: 8 to 256 characters, and at most 72 bytes because BCrypt
 * cannot hash more (a longer password makes the backend fail with a 500).
 * Returns `true`, or the message of the first rule that is broken.
 */
export function checkPassword(password: string): true | string {
    if (!password.trim()) return "Password is required";
    if (password.length < 8) return "Use at least 8 characters";
    if (new TextEncoder().encode(password).length > 72) return "This password is too long (72 bytes at most)";
    return true;
}
