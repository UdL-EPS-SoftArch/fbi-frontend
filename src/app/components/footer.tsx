import Link from "next/link";

const footerLinks = [
    { href: "/how-it-works", label: "How It Works" },
    { href: "/ranking-criteria", label: "Ranking criteria" },
    { href: "/terms", label: "Terms of Use" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/report-a-problem", label: "Report a Problem" },
];

export default function Footer() {
    return (
        <footer className="border-t-4 border-edge bg-surface-1">
            <div className="max-w-[1240px] mx-auto px-6 py-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <p className="font-pixel text-[0.625rem] leading-5 text-muted-foreground">
                    FBI · UNIVERSITY OF LLEIDA<br/>GAME OVER IS JUST A CONTINUE
                </p>
                <nav aria-label="Footer">
                    <ul className="flex flex-wrap gap-x-6 gap-y-1">
                        {footerLinks.map(({ href, label }) => (
                            <li key={href}>
                                <Link href={href} className="inline-flex min-h-11 items-center text-cyan-arcade hover:text-yellow-arcade">
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </footer>
    );
}
