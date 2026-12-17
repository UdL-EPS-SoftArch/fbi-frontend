"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/app/components/authentication";
import Loginbar from "@/app/components/loginbar";
import { isAdmin, isStudent } from "@/lib/roles";
import { buttonVariants } from "@/components/ui/button";
import { LogoSprite } from "@/components/sprites/logoSprite";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

const publicLinks: NavLink[] = [
    { href: "/", label: "Home" },
    { href: "/subjects", label: "Subjects" },
    { href: "/tests", label: "Catalog" },
    { href: "/leaderboard", label: "Leaderboards" },
];

const studentLinks: NavLink[] = [
    { href: "/my-tests", label: "My tests" },
    { href: "/me/history", label: "History" },
    { href: "/me", label: "Profile" },
];

/** Only students earn badges (FE-EST-27): administrators' attempts never compete. */
const badgeLinks: NavLink[] = [
    { href: "/me/badges", label: "Badges" },
];

const adminLinks: NavLink[] = [
    { href: "/admin", label: "Administration" },
];

function isActive(pathname: string, href: string) {
    if (href === "/") return pathname === "/";
    // "/me" must not stay highlighted on "/me/history".
    if (href === "/me") return pathname === "/me";
    return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar() {
    const pathname = usePathname();
    const { user } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const [openedOn, setOpenedOn] = useState(pathname);
    const toggleRef = useRef<HTMLButtonElement>(null);

    // The mobile menu closes by itself when the user navigates.
    if (openedOn !== pathname) {
        setOpenedOn(pathname);
        setMenuOpen(false);
    }

    useEffect(() => {
        if (!menuOpen) return;
        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setMenuOpen(false);
                toggleRef.current?.focus();
            }
        }
        document.addEventListener("keydown", closeOnEscape);
        return () => document.removeEventListener("keydown", closeOnEscape);
    }, [menuOpen]);

    const links = [
        ...publicLinks,
        ...(isStudent(user) ? studentLinks : []),
        ...(isStudent(user) && !isAdmin(user) ? badgeLinks : []),
        ...(isAdmin(user) ? adminLinks : []),
    ];

    return (
        <header className="bg-surface-1 border-b-4 border-edge">
            <div className="max-w-[1240px] mx-auto px-6 py-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/" className="flex items-center gap-3">
                    <LogoSprite/>
                    <span className="flex flex-col gap-1">
                        <span className="font-pixel text-lg">FBI</span>
                        <span className="text-lg leading-none text-muted-foreground">UdL TEST ARCADE</span>
                    </span>
                </Link>

                <button
                    ref={toggleRef}
                    type="button"
                    className={cn(buttonVariants({ variant: "secondary", size: "icon" }), "ml-auto md:hidden")}
                    aria-expanded={menuOpen}
                    aria-controls="site-menu"
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    {menuOpen ? <X aria-hidden="true" className="h-6 w-6"/> : <Menu aria-hidden="true" className="h-6 w-6"/>}
                </button>

                {/* Hidden (and so not focusable) on mobile widths until the menu is opened. */}
                <div
                    id="site-menu"
                    className={`${menuOpen ? "flex" : "hidden"} w-full flex-col gap-4 md:flex md:w-auto md:flex-1 md:flex-row md:flex-wrap md:items-center md:gap-6`}
                >
                    <nav aria-label="Main">
                        <ul className="flex flex-col gap-1 md:flex-row md:flex-wrap md:items-center md:gap-x-5">
                            {links.map(({ href, label }) => {
                                const active = isActive(pathname, href);
                                return (
                                    <li key={href}>
                                        <Link
                                            href={href}
                                            aria-current={active ? "page" : undefined}
                                            className={
                                                // The admin panel stands out as a yellow button (design 4.1).
                                                href === "/admin"
                                                    ? cn(buttonVariants({ variant: "highlight", size: "sm" }), active && "underline underline-offset-4")
                                                    : cn(
                                                        "inline-flex min-h-11 items-center text-[1.625rem] hover:text-yellow-arcade",
                                                        active ? "text-yellow-arcade underline decoration-4 underline-offset-8" : "text-cyan-arcade",
                                                    )
                                            }
                                        >
                                            {label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="md:ml-auto">
                        <Loginbar/>
                    </div>
                </div>
            </div>
        </header>
    );
}
