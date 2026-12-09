"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirmDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The interactive parts of the diagnostic page; the E2E suite drives them with the keyboard. */
export function ComponentsDemo() {
    const [deleteTest, setDeleteTest] = useState(false);
    const [deleteSubject, setDeleteSubject] = useState(false);
    const [confirmed, setConfirmed] = useState(0);
    const [subject, setSubject] = useState("");
    const [accepted, setAccepted] = useState(false);
    const [visibility, setVisibility] = useState("private");

    async function slowConfirm() {
        setConfirmed((count) => count + 1);
        await wait(400);
    }

    return (
        <div className="grid gap-8">
            <section aria-labelledby="demo-confirm" className="grid gap-3">
                <h2 id="demo-confirm" className="text-lg font-semibold">Confirm dialog</h2>
                <div className="flex flex-wrap gap-2">
                    <Button variant="destructive" onClick={() => setDeleteTest(true)}>Delete test</Button>
                    <Button variant="outline" onClick={() => setDeleteSubject(true)}>Delete subject</Button>
                </div>
                <p>Confirmations: <span data-testid="confirm-count">{confirmed}</span></p>
                <ConfirmDialog
                    open={deleteTest}
                    onOpenChange={setDeleteTest}
                    title="Delete test"
                    itemName="Algorithms 2024"
                    impact="Its attempts are kept, but the test will no longer be listed."
                    confirmLabel="Delete"
                    pendingLabel="Deleting…"
                    destructive
                    onConfirm={slowConfirm}
                />
                <ConfirmDialog
                    open={deleteSubject}
                    onOpenChange={setDeleteSubject}
                    title="Delete subject"
                    itemName="Databases"
                    impact="All its tests are withdrawn."
                    confirmLabel="Delete subject"
                    requireTypedName
                    destructive
                    onConfirm={slowConfirm}
                />
            </section>

            <section aria-labelledby="demo-controls" className="grid gap-4">
                <h2 id="demo-controls" className="text-lg font-semibold">Form controls</h2>

                <div className="grid max-w-sm gap-2">
                    <Label htmlFor="demo-subject">Subject</Label>
                    <Select value={subject} onValueChange={setSubject}>
                        <SelectTrigger id="demo-subject" className="w-full">
                            <SelectValue placeholder="Choose a subject"/>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="algorithms">Algorithms</SelectItem>
                            <SelectItem value="databases">Databases</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex items-center gap-2">
                    <Checkbox id="demo-terms" checked={accepted} onCheckedChange={(value) => setAccepted(value === true)}/>
                    <Label htmlFor="demo-terms">I accept the terms</Label>
                </div>

                <RadioGroup value={visibility} onValueChange={setVisibility} aria-label="Visibility">
                    <div className="flex items-center gap-2">
                        <RadioGroupItem value="public" id="demo-public"/>
                        <Label htmlFor="demo-public">Public</Label>
                    </div>
                    <div className="flex items-center gap-2">
                        <RadioGroupItem value="private" id="demo-private"/>
                        <Label htmlFor="demo-private">Private</Label>
                    </div>
                </RadioGroup>
                <p>Selected: <span data-testid="selection">{subject || "no subject"}, {accepted ? "accepted" : "not accepted"}, {visibility}</span></p>
            </section>

            <section aria-labelledby="demo-navigation" className="grid gap-4">
                <h2 id="demo-navigation" className="text-lg font-semibold">Navigation and feedback</h2>

                <Tabs defaultValue="overview">
                    <TabsList>
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="details">Details</TabsTrigger>
                    </TabsList>
                    <TabsContent value="overview">Overview content</TabsContent>
                    <TabsContent value="details">Details content</TabsContent>
                </Tabs>

                <div className="flex flex-wrap gap-2">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="outline">More information</Button>
                        </TooltipTrigger>
                        <TooltipContent>Shown on hover and on keyboard focus</TooltipContent>
                    </Tooltip>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline">Actions</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onSelect={() => toast("Edit chosen")}>Edit</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => toast("Duplicate chosen")}>Duplicate</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button onClick={() => toast.success("Saved")}>Show toast</Button>
                </div>
            </section>
        </div>
    );
}
