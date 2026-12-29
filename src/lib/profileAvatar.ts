/** The backend accepts JPG, PNG and WebP images of at most 2 MB; anything else is refused before uploading. */
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

/** The reason a file cannot be used as an avatar, or `null` when it can. */
export function avatarProblem(file: { type: string; size: number }): string | null {
    if (!AVATAR_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP image";
    if (file.size > AVATAR_MAX_BYTES) return "The image must be at most 2 MB";
    return null;
}

export function readAsDataUri(file: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}
