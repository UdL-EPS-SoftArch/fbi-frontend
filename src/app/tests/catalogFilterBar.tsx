"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    type CatalogFilters, catalogHref, DIFFICULTIES, parseTags, TEST_TYPES,
} from "@/lib/catalogFilters";
import type { TestDifficulty, TestType } from "@/types/test";

type Values = {
    q: string;
    subject: string;
    type: TestType | "";
    difficulty: TestDifficulty | "";
    tags: string;
    sort: CatalogFilters["sort"];
};

type Props = { filters: CatalogFilters; subjects: { id: string; name: string }[] };

const selectClass = "min-h-11 w-full min-w-0 border border-input bg-card px-3 text-foreground";

/**
 * The catalog's search box and filters (FE-COM-04). It only changes the URL: the page reads the
 * filters from it, so the results survive a reload and can be shared. A new search starts on page 1.
 */
export function CatalogFilterBar({ filters, subjects }: Props) {
    const router = useRouter();
    const { register, handleSubmit } = useForm<Values>({
        defaultValues: { ...filters, tags: filters.tags.join(", ") },
    });

    function apply(values: Values) {
        router.push(catalogHref({ ...values, q: values.q.trim(), tags: parseTags(values.tags) }));
    }

    return (
        <form role="search" aria-label="Search tests" onSubmit={handleSubmit(apply)}
              className="grid min-w-0 gap-4 border-2 border-edge bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="grid min-w-0 gap-2 sm:col-span-2 lg:col-span-3">
                <Label htmlFor="catalog-q">Keyword</Label>
                <Input id="catalog-q" type="search" maxLength={100} placeholder="Search by title"
                       {...register("q")}/>
            </div>
            <div className="grid min-w-0 content-start gap-2">
                <Label htmlFor="catalog-subject">Subject</Label>
                <select id="catalog-subject" className={selectClass} {...register("subject")}>
                    <option value="">All subjects</option>
                    {subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                </select>
            </div>
            <div className="grid min-w-0 content-start gap-2">
                <Label htmlFor="catalog-type">Type</Label>
                <select id="catalog-type" className={selectClass} {...register("type")}>
                    <option value="">All types</option>
                    {TEST_TYPES.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
            </div>
            <div className="grid min-w-0 content-start gap-2">
                <Label htmlFor="catalog-difficulty">Difficulty</Label>
                <select id="catalog-difficulty" className={selectClass} {...register("difficulty")}>
                    <option value="">Any difficulty</option>
                    {DIFFICULTIES.map(level => <option key={level.value} value={level.value}>{level.label}</option>)}
                </select>
            </div>
            <div className="grid min-w-0 content-start gap-2">
                <Label htmlFor="catalog-tags">Tags</Label>
                <Input id="catalog-tags" placeholder="e.g. matrices, vectors" aria-describedby="catalog-tags-hint"
                       {...register("tags")}/>
                <p id="catalog-tags-hint" className="text-sm text-text-2">Separate tags with commas; any of them matches.</p>
            </div>
            <div className="grid min-w-0 content-start gap-2">
                <Label htmlFor="catalog-sort">Sort by</Label>
                <select id="catalog-sort" className={selectClass} {...register("sort")}>
                    <option value="newest">Newest</option>
                    <option value="popular">Most popular</option>
                </select>
            </div>
            <div className="flex items-end">
                <Button type="submit" className="w-full sm:w-auto">Search</Button>
            </div>
        </form>
    );
}
