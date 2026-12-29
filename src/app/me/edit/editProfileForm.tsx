"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { toApiError, type ApiError } from "@/api/apiError";
import { UsersService, type ProfileChanges } from "@/api/userApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { clientAuthProvider } from "@/lib/authProvider";
import { storeCredentials } from "@/lib/credentials";
import { avatarProblem, readAsDataUri } from "@/lib/profileAvatar";
import { useApiErrorRedirect } from "@/lib/useApiErrorRedirect";
import { useRetryCountdown } from "@/lib/useRetryCountdown";

type FormValues = { username: string; fullName: string; bio: string };

type Props = {
    uri: string;
    initial: FormValues & { profilePicture: string | null };
};

const BIO_MAX = 500;

/** The login name is part of the stored Basic credentials, so a new name replaces the old one there. */
async function keepLoggedInAs(username: string) {
    const stored = await clientAuthProvider().getAuth();
    const decoded = stored?.startsWith("Basic ") ? atob(stored.slice(6)) : null;
    if (decoded === null) return;
    // The password may contain ":"; only the first one separates it from the name.
    const password = decoded.slice(decoded.indexOf(":") + 1);
    storeCredentials(`Basic ${btoa(`${username}:${password}`)}`);
}

export function EditProfileForm({ uri, initial }: Props) {
    const router = useRouter();
    const redirectOnApiError = useApiErrorRedirect();
    const {
        register, handleSubmit, setError, control, formState: { errors, isSubmitting },
    } = useForm<FormValues>({ defaultValues: { username: initial.username, fullName: initial.fullName, bio: initial.bio } });
    const bio = useWatch({ control, name: "bio" });
    const [saved, setSaved] = useState(initial);
    // `undefined`: keep the current avatar; `null`: remove it; a string: the new image.
    const [avatar, setAvatar] = useState<string | null | undefined>(undefined);
    const [avatarError, setAvatarError] = useState<string | null>(null);
    const [apiError, setApiError] = useState<ApiError | null>(null);
    const [updated, setUpdated] = useState(false);
    const secondsLeft = useRetryCountdown(apiError);

    const shownAvatar = avatar === undefined ? saved.profilePicture : avatar;

    async function chooseAvatar(file: File | undefined) {
        setAvatarError(null);
        if (!file) return;
        const problem = avatarProblem(file);
        if (problem) {
            setAvatarError(problem);
            return;
        }
        setAvatar(await readAsDataUri(file));
    }

    const onSubmit: SubmitHandler<FormValues> = async (values) => {
        setApiError(null);
        setUpdated(false);
        // Only the fields that changed are sent, and never anything but the editable ones.
        const changes: ProfileChanges = {};
        const username = values.username.trim();
        if (username !== saved.username) changes.username = username;
        if (values.fullName.trim() !== saved.fullName) changes.fullName = values.fullName.trim() || null;
        if (values.bio.trim() !== saved.bio) changes.bio = values.bio.trim() || null;
        if (avatar !== undefined) changes.profilePicture = avatar;
        if (Object.keys(changes).length === 0) {
            setUpdated(true);
            return;
        }

        try {
            await new UsersService(clientAuthProvider()).updateProfile(uri, changes);
            if (changes.username) await keepLoggedInAs(changes.username);
            setSaved({
                username,
                fullName: values.fullName.trim(),
                bio: values.bio.trim(),
                profilePicture: avatar === undefined ? saved.profilePicture : avatar,
            });
            setAvatar(undefined);
            setUpdated(true);
            router.refresh();
        } catch (error) {
            const failure = toApiError(error);
            if (redirectOnApiError(failure)) return;
            // The username is the only editable field that can clash with other accounts.
            if (failure.status === 409) setError("username", { type: "server", message: failure.message });
            else setApiError(failure);
        }
    };

    return (
        <Card>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
                    {updated && <p role="status">Profile updated</p>}
                    <FormError error={apiError} onRetry={handleSubmit(onSubmit)}/>
                    <div>
                        <Label htmlFor="username">Username</Label>
                        <Input
                            id="username"
                            autoComplete="username"
                            aria-invalid={errors.username ? true : undefined}
                            {...register("username", { validate: value => value.trim() !== "" || "Username is required" })}
                        />
                        {errors.username && <p role="alert" className="mt-1 text-sm text-danger-text">{errors.username.message}</p>}
                    </div>
                    <div>
                        <Label htmlFor="fullName">Full name</Label>
                        <Input id="fullName" autoComplete="name" {...register("fullName")}/>
                    </div>
                    <div>
                        <Label htmlFor="bio">Bio</Label>
                        <Textarea
                            id="bio"
                            maxLength={BIO_MAX}
                            aria-invalid={errors.bio ? true : undefined}
                            {...register("bio", { maxLength: { value: BIO_MAX, message: `At most ${BIO_MAX} characters` } })}
                        />
                        <p className="mt-1 text-sm text-muted-foreground">{bio.length} / {BIO_MAX}</p>
                    </div>
                    <div>
                        <Label htmlFor="avatar">Avatar</Label>
                        {shownAvatar && (
                            // eslint-disable-next-line @next/next/no-img-element -- a data URI the user just chose
                            <img src={shownAvatar} alt="Your avatar" className="mb-2 size-20 border-4 border-edge object-cover"/>
                        )}
                        <Input
                            id="avatar"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={event => {
                                void chooseAvatar(event.target.files?.[0]);
                                event.target.value = "";
                            }}
                        />
                        <p className="mt-1 text-sm text-muted-foreground">JPG, PNG or WebP, up to 2 MB.</p>
                        {avatarError && <p role="alert" className="mt-1 text-sm text-danger-text">{avatarError}</p>}
                        {shownAvatar && (
                            <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setAvatar(null)}>
                                Remove avatar
                            </Button>
                        )}
                    </div>
                    <Button type="submit" disabled={isSubmitting || secondsLeft > 0}>
                        {isSubmitting ? "Saving…" : "Save changes"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
