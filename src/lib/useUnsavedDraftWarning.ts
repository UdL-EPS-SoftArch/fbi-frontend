"use client";

import { useEffect } from "react";

const beforeLogout = "fbi:before-logout";

export function canLeaveForLogout() {
    return window.dispatchEvent(new Event(beforeLogout, { cancelable: true }));
}

export function useUnsavedDraftWarning(dirty: boolean) {
    useEffect(() => {
        if (!dirty) return;

        function warn(event: BeforeUnloadEvent) {
            event.preventDefault();
            event.returnValue = true;
        }

        function followLink(event: MouseEvent) {
            if (event.defaultPrevented || event.button !== 0 ||
                event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
            if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") ||
                (link.target && link.target !== "_self")) return;
            const url = new URL(link.href);
            if (url.origin !== window.location.origin ||
                url.pathname + url.search === window.location.pathname + window.location.search) return;

            // Next.js client-side navigation does not dispatch beforeunload.
            event.preventDefault();
            window.location.assign(url);
        }

        function confirmLogout(event: Event) {
            if (!window.confirm("You have unsaved draft changes. Leave without saving?")) {
                event.preventDefault();
                return;
            }
            window.removeEventListener("beforeunload", warn);
        }

        window.addEventListener("beforeunload", warn);
        window.addEventListener(beforeLogout, confirmLogout);
        document.addEventListener("click", followLink, true);
        return () => {
            window.removeEventListener("beforeunload", warn);
            window.removeEventListener(beforeLogout, confirmLogout);
            document.removeEventListener("click", followLink, true);
        };
    }, [dirty]);
}
