import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

const TABS = [
    { key: "mine", href: "/me/badges", label: "My badges" },
    { key: "all", href: "/me/badges/all", label: "All badges" },
] as const;

/** Title, intro and the tabs shared by the badges pages (FE-EST-27, FE-EST-28). */
export function BadgesHeader({ title, current }: { title: string; current: (typeof TABS)[number]["key"] }) {
    return (
        <header className="flex flex-col gap-4">
            <h1>{title}</h1>
            <p className="max-w-2xl text-text-2">Badges are awarded when you submit official tests.</p>
            <nav aria-label="Badge views" className="flex flex-wrap gap-2">
                {TABS.map(tab => (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        aria-current={tab.key === current ? "page" : undefined}
                        className={buttonVariants({ variant: tab.key === current ? "default" : "outline", size: "sm" })}
                    >
                        {tab.label}
                    </Link>
                ))}
            </nav>
        </header>
    );
}

export function BadgeIcon({ url }: { url: string | null }) {
    return url ? (
        // eslint-disable-next-line @next/next/no-img-element -- icons come from any host
        <img src={url} alt="" className="size-12 shrink-0"/>
    ) : (
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center bg-yellow-arcade font-pixel text-ink-dark">★</span>
    );
}
