import halfred, {Resource} from "halfred";
import type {AuthProvider} from "@/lib/authProvider";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || "http://127.0.0.1:8080";

export function mergeHal<T>(obj: Resource): (T & Resource) {
    return Object.assign(obj, halfred.parse(obj)) as T & Resource;
}

export function mergeHalArray<T>(objs: Resource[]): (T & Resource)[] {
    return objs.map(o => Object.assign(o, halfred.parse(o)) as T & Resource);
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function requestHal(
    method: HttpMethod,
    path: string,
    authProvider: AuthProvider,
    body?: object,
): Promise<Resource | null> {
    const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
    const authorization = await authProvider.getAuth();
    const res = await fetch(url, {
        method,
        headers: {
            "Accept": "application/hal+json",
            ...(body !== undefined ? {"Content-Type": "application/json"} : {}),
            ...(authorization ? {Authorization: authorization} : {}),
        },
        ...(body !== undefined ? {body: JSON.stringify(body)} : {}),
        cache: "no-store",
    });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status} on ${method} ${url}`);
    }
    // 204 No Content (or an empty body) is a valid answer to PUT/PATCH/DELETE.
    const text = res.status === 204 ? "" : await res.text();
    return text ? halfred.parse(JSON.parse(text)) : null;
}

async function requestHalBody(
    method: HttpMethod,
    path: string,
    authProvider: AuthProvider,
    body?: object,
): Promise<Resource> {
    const resource = await requestHal(method, path, authProvider, body);
    if (!resource) {
        throw new Error(`Empty response on ${method} ${path}`);
    }
    return resource;
}

export function getHal(path: string, authProvider: AuthProvider): Promise<Resource> {
    return requestHalBody("GET", path, authProvider);
}

export function postHal(path: string, body: object, authProvider: AuthProvider): Promise<Resource> {
    return requestHalBody("POST", path, authProvider, body);
}

/** Returns `null` when the backend answers 204 No Content. */
export function patchHal(path: string, body: object, authProvider: AuthProvider): Promise<Resource | null> {
    return requestHal("PATCH", path, authProvider, body);
}

/** Returns `null` when the backend answers 204 No Content. */
export function putHal(path: string, body: object, authProvider: AuthProvider): Promise<Resource | null> {
    return requestHal("PUT", path, authProvider, body);
}

export async function deleteHal(path: string, authProvider: AuthProvider): Promise<void> {
    await requestHal("DELETE", path, authProvider);
}
