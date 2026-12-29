import { Resource } from "halfred";

export interface AuthorityEntity {
    authority: string;
}

export interface UserEntity {
    uri?: string;
    username: string;
    email?: string;
    password?: string;
    authorities?: AuthorityEntity[];
    /** Registration date, read-only. */
    createdAt?: string;
    fullName?: string | null;
    bio?: string | null;
    /** A base64 data URI. */
    profilePicture?: string | null;
}

export type User = UserEntity & Resource;
