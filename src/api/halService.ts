import type { Resource } from "halfred";
import type { AuthProvider } from "@/lib/authProvider";
import type { PageMetadata, PageParams, PageResult } from "@/types/page";
import { deleteHal, getHal, getHalWithEtag, mergeHal, mergeHalArray, patchHal, postHal, putHal } from "./halClient";

export async function* readPages<T>(load: (page: number) => Promise<PageResult<T>>) {
    let pageNumber = 0;
    let totalPages: number;
    do {
        const { items, page } = await load(pageNumber++);
        yield items;
        totalPages = page.totalPages;
    } while (pageNumber < totalPages);
}

/**
 * Shared Spring Data REST plumbing. Each entity service extends it and exposes
 * only the operations the backend allows (the helpers are `protected`).
 *
 * `collection` is both the URL segment (`/tests`) and the `_embedded` rel.
 */
export abstract class HalService<T extends Resource> {
    protected constructor(
        protected readonly authProvider: AuthProvider,
        private readonly collection: string,
    ) {
    }

    protected static query(params: PageParams = {}, extra: Record<string, string> = {}): URLSearchParams {
        const search = new URLSearchParams(extra);
        if (params.page !== undefined) search.set("page", String(params.page));
        if (params.size !== undefined) search.set("size", String(params.size));
        params.sort?.forEach(s => search.append("sort", s));
        return search;
    }

    private static withQuery(path: string, search: URLSearchParams): string {
        const qs = search.toString();
        if (!qs) return path;
        return path + (path.includes("?") ? "&" : "?") + qs;
    }

    private static toPage<R extends Resource>(resource: Resource, rel: string): PageResult<R> {
        const items = mergeHalArray<R>(resource.embeddedArray(rel) || []);
        const page = (resource.original().page as PageMetadata | undefined) ?? {
            size: items.length,
            totalElements: items.length,
            totalPages: 1,
            number: 0,
        };
        return { items, page };
    }

    protected async list(params?: PageParams): Promise<PageResult<T>> {
        const path = HalService.withQuery(`/${this.collection}`, HalService.query(params));
        return HalService.toPage<T>(await getHal(path, this.authProvider), this.collection);
    }

    /** Runs a Spring Data REST `/search/<method>` query. */
    protected async search<R extends Resource = T>(method: string, args: Record<string, string>, params?: PageParams): Promise<PageResult<R>> {
        const path = HalService.withQuery(`/${this.collection}/search/${method}`, HalService.query(params, args));
        return HalService.toPage<R>(await getHal(path, this.authProvider), this.collection);
    }

    protected async getById(id: string): Promise<T> {
        return mergeHal<T>(await getHal(`/${this.collection}/${id}`, this.authProvider));
    }

    async getVersionedItem(id: string) {
        const { resource, etag } = await getHalWithEtag(`/${this.collection}/${id}`, this.authProvider);
        return { item: mergeHal<T>(resource), etag };
    }

    protected async create(payload: object): Promise<T> {
        return mergeHal<T>(await postHal(`/${this.collection}`, payload, this.authProvider));
    }

    /** PATCH: partial update. Accepts the entity (its `self` link) or an id. */
    protected async update(target: Resource | string, changes: object, etag?: string): Promise<T> {
        const path = this.pathOf(target);
        const resource = await patchHal(path, changes, this.authProvider, etag);
        return mergeHal<T>(resource ?? await getHal(path, this.authProvider));
    }

    /** PUT: full replacement. Accepts the entity (its `self` link) or an id. */
    protected async replace(target: Resource | string, payload: object): Promise<T> {
        const path = this.pathOf(target);
        const resource = await putHal(path, payload, this.authProvider);
        return mergeHal<T>(resource ?? await getHal(path, this.authProvider));
    }

    protected remove(target: Resource | string, etag?: string): Promise<void> {
        return deleteHal(this.pathOf(target), this.authProvider, etag);
    }

    /** Follows a single-valued HAL link (e.g. `test.subject`). */
    protected async followOne<R extends Resource>(entity: Resource, rel: string): Promise<R> {
        return mergeHal<R>(await getHal(this.hrefOf(entity, rel), this.authProvider));
    }

    private hrefOf(entity: Resource, rel: string): string {
        const link = entity.link(rel);
        if (!link) throw new Error(`Resource has no "${rel}" link`);
        // Spring templated links look like `/tests/1/subject{?projection}`.
        return link.href.replace(/\{[^}]*}$/, "");
    }

    private pathOf(target: Resource | string): string {
        return typeof target === "string" ? `/${this.collection}/${target}` : this.hrefOf(target, "self");
    }
}
