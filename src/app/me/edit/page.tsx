import type { Metadata } from "next";
import { requireUser } from "@/lib/guards";
import { EditProfileForm } from "./editProfileForm";

export const metadata: Metadata = { title: "Edit my profile" };

/** FE-EST-30: the profile fields the backend lets the user change. */
export default async function EditProfilePage() {
    const user = await requireUser("/me/edit");

    return (
        <main className="mx-auto w-full max-w-xl px-6 py-16">
            <h1 className="mb-8">Edit my profile</h1>
            <EditProfileForm
                uri={user.uri ?? ""}
                initial={{
                    username: user.username,
                    fullName: user.fullName ?? "",
                    bio: user.bio ?? "",
                    profilePicture: user.profilePicture ?? null,
                }}
            />
        </main>
    );
}
