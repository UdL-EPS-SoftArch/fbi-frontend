import halfred, {Resource} from "halfred";
import {unstable_rethrow} from "next/navigation";
import type {AuthProvider} from "@/lib/authProvider";
import {ApiError, apiErrorFromResponse} from "./apiError";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || "http://127.0.0.1:8080";

export function mergeHal<T>(obj: Resource): (T & Resource) {
    return Object.assign(obj, halfred.parse(obj)) as T & Resource;
}

export function mergeHalArray<T>(objs: Resource[]): (T & Resource)[] {
    return objs.map(o => Object.assign(o, halfred.parse(o)) as T & Resource);
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Throws `ApiError` on any failure, including network ones. Never retries. */
async function requestHal(
    method: HttpMethod,
    path: string,
    authProvider: AuthProvider,
    body?: object,
    options?: { etag?: string; onHeaders?: (headers: Headers) => void },
): Promise<Resource | null> {
    const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
    const authorization = await authProvider.getAuth();
    try {
        const res = await fetch(url, {
            method,
            headers: {
                "Accept": "application/hal+json",
                ...(body !== undefined ? {"Content-Type": "application/json"} : {}),
                ...(authorization ? {Authorization: authorization} : {}),
                ...(options?.etag ? {"If-Match": options.etag} : {}),
            },
            ...(body !== undefined ? {body: JSON.stringify(body)} : {}),
            cache: "no-store",
        });
        if (!res.ok) {
            throw await apiErrorFromResponse(res);
        }
        // 204 No Content (or an empty body) is a valid answer to PUT/PATCH/DELETE.
        const text = res.status === 204 ? "" : await res.text();
        options?.onHeaders?.(res.headers);
        return text ? halfred.parse(JSON.parse(text)) : null;
    } catch (error) {
        unstable_rethrow(error); // let Next.js control-flow errors through
        if (error instanceof ApiError) throw error;
        throw new ApiError({status: 0});
    }
}

async function requestHalBody(
    method: HttpMethod,
    path: string,
    authProvider: AuthProvider,
    body?: object,
): Promise<Resource> {
    const resource = await requestHal(method, path, authProvider, body);
    if (!resource) {
        throw new ApiError({status: 502, code: "EMPTY_RESPONSE"});
    }
    return resource;
}

export function getHal(path: string, authProvider: AuthProvider): Promise<Resource> {
    return requestHalBody("GET", path, authProvider);
}

export async function getHalWithEtag(
    path: string, authProvider: AuthProvider,
): Promise<{ resource: Resource; etag: string | null }> {
    let etag: string | null = null;
    const resource = await requestHal("GET", path, authProvider, undefined, {
        onHeaders: headers => { etag = headers.get("ETag"); },
    });
    if (!resource) throw new ApiError({status: 502, code: "EMPTY_RESPONSE"});
    return { resource, etag };
}

export function postHal(path: string, body: object, authProvider: AuthProvider): Promise<Resource> {
    return requestHalBody("POST", path, authProvider, body);
}

/** Returns `null` when the backend answers 204 No Content. */
export function patchHal(path: string, body: object, authProvider: AuthProvider, etag?: string): Promise<Resource | null> {
    return requestHal("PATCH", path, authProvider, body, { etag });
}

/** Returns `null` when the backend answers 204 No Content. */
export function putHal(path: string, body: object, authProvider: AuthProvider): Promise<Resource | null> {
    return requestHal("PUT", path, authProvider, body);
}

export async function deleteHal(path: string, authProvider: AuthProvider, etag?: string): Promise<void> {
    await requestHal("DELETE", path, authProvider, undefined, { etag });
}
