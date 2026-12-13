import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function EditorTabs({ children, answerKey, validation }: {
    children: ReactNode;
    answerKey: ReactNode;
    validation?: ReactNode;
}) {
    return (
        <Tabs defaultValue="edit" className="min-w-0 gap-4">
            <TabsList aria-label="Test editor" className="h-auto max-w-full flex-wrap justify-start">
                <TabsTrigger value="edit">Edit</TabsTrigger>
                <TabsTrigger value="answer-key">Answer key</TabsTrigger>
                {validation && <TabsTrigger value="validate">Validate</TabsTrigger>}
            </TabsList>
            <TabsContent value="edit" forceMount className="grid min-w-0 gap-5 data-[state=inactive]:hidden">
                {children}
            </TabsContent>
            <TabsContent value="answer-key" className="min-w-0">
                {answerKey}
            </TabsContent>
            {validation && (
                <TabsContent value="validate" className="min-w-0">
                    {validation}
                </TabsContent>
            )}
        </Tabs>
    );
}
