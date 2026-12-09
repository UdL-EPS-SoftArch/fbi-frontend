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
        <footer className="border-t bg-white dark:bg-black">
            <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold">FBI</p>
                <nav aria-label="Footer">
                    <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600 dark:text-gray-400">
                        {footerLinks.map(({ href, label }) => (
                            <li key={href}>
                                <Link href={href} className="hover:text-gray-900 dark:hover:text-gray-100 transition">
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
