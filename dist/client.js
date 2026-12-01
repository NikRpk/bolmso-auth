"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { clearBrowserHostOnlySupabaseCookies, getBolmsoCookieOptions, isBolmsoHostname, } from "./cookies.js";
import { getBolmsoUserProfile, updateBolmsoUserProfile, } from "./profile.js";
import { buildBolmsoAccountUrl, buildBolmsoLoginUrl, buildBolmsoLogoutUrl, } from "./urls.js";
export * from "./cookies.js";
export * from "./urls.js";
export * from "./profile.js";
export function createBolmsoBrowserClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
    }
    clearBrowserHostOnlySupabaseCookies(true);
    return createBrowserClient(url, anonKey, {
        cookieOptions: getBolmsoCookieOptions(),
    });
}
let sharedClient = null;
export function getBolmsoSupabaseClient() {
    if (sharedClient)
        return sharedClient;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey)
        return null;
    clearBrowserHostOnlySupabaseCookies(true);
    sharedClient = createBrowserClient(url, anonKey, {
        cookieOptions: getBolmsoCookieOptions(),
    });
    return sharedClient;
}
export function useBolmsoAuth() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(() => Boolean(getBolmsoSupabaseClient()));
    useEffect(() => {
        const supabase = getBolmsoSupabaseClient();
        if (!supabase)
            return;
        let active = true;
        async function hydrateUser(rawUser) {
            if (!rawUser) {
                if (active) {
                    setUser(null);
                    setLoading(false);
                }
                return;
            }
            const profile = await getBolmsoUserProfile(supabase, rawUser);
            if (!active)
                return;
            setUser(profile);
            setLoading(false);
        }
        supabase.auth.getUser().then(({ data }) => {
            hydrateUser(data.user ?? null);
        });
        const { data: { subscription }, } = supabase.auth.onAuthStateChange((_event, session) => {
            hydrateUser(session?.user ?? null);
        });
        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);
    const updateProfile = async (updates) => {
        const supabase = getBolmsoSupabaseClient();
        if (!supabase || !user)
            return { error: "Not signed in." };
        const result = await updateBolmsoUserProfile(supabase, user.id, updates);
        if (!result.error) {
            setUser((prev) => prev
                ? {
                    ...prev,
                    displayName: updates.displayName !== undefined
                        ? updates.displayName.trim() || prev.displayName
                        : prev.displayName,
                    avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : prev.avatarUrl,
                    preferredLanguage: updates.preferredLanguage !== undefined
                        ? updates.preferredLanguage
                        : prev.preferredLanguage,
                }
                : prev);
        }
        return result;
    };
    const signOut = async () => {
        clearBrowserHostOnlySupabaseCookies(false);
        const supabase = getBolmsoSupabaseClient();
        if (supabase) {
            await supabase.auth.signOut();
        }
        setUser(null);
    };
    return { user, loading, signOut, updateProfile };
}
export function BolmsoAuthButton({ nextUrl, hubOrigin, showSignUp = true, showAccountLink = true, className = "", ...themeOptions }) {
    const { user, loading, signOut } = useBolmsoAuth();
    const currentUrl = nextUrl ??
        (typeof window !== "undefined" ? window.location.href : undefined);
    const signInHref = buildBolmsoLoginUrl({
        ...themeOptions,
        mode: "signin",
        nextUrl: currentUrl,
        hubOrigin,
    });
    const signUpHref = buildBolmsoLoginUrl({
        ...themeOptions,
        mode: "signup",
        nextUrl: currentUrl,
        hubOrigin,
    });
    const accountHref = buildBolmsoAccountUrl({
        ...themeOptions,
        nextUrl: currentUrl,
        hubOrigin,
    });
    if (loading) {
        return (_jsx("div", { className: `inline-flex items-center gap-2 text-xs opacity-60 ${className}`, children: _jsx("span", { children: "\u2022\u2022\u2022" }) }));
    }
    if (user) {
        const initials = user.displayName
            .split(/\s+/)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
        const identity = (_jsxs("span", { className: "inline-flex items-center gap-2 font-medium", children: [_jsx("span", { style: themeOptions.accent
                        ? { backgroundColor: themeOptions.accent, color: "#ffffff" }
                        : undefined, className: "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold", children: initials }), _jsx("span", { children: user.displayName })] }));
        return (_jsxs("div", { className: `inline-flex items-center gap-2.5 text-sm ${className}`, children: [showAccountLink ? (_jsx("a", { href: accountHref, title: "Account settings", className: "hover:opacity-80", children: identity })) : (identity), _jsx("button", { type: "button", onClick: signOut, className: "btn btn-outline", children: "Sign out" })] }));
    }
    return (_jsxs("div", { className: `inline-flex items-center gap-2 text-sm ${className}`, children: [_jsx("a", { href: signInHref, className: "btn btn-outline", children: "Sign in" }), showSignUp && (_jsx("a", { href: signUpHref, className: "btn btn-primary", children: "Sign up" }))] }));
}
function resolveTargetUrl(rawNext, defaultNext) {
    const chosen = rawNext || defaultNext;
    if (chosen.startsWith("http"))
        return chosen;
    const path = chosen.startsWith("/") ? chosen : `/${chosen}`;
    return `${window.location.origin}${path}`;
}
export function BolmsoLoginRedirect({ defaultNext = "/", defaultMode = "signin", hubOrigin, checkExistingSession = false, onExistingSession, renderRedirecting, renderNotAdmin, ...themeOptions }) {
    const [status, setStatus] = useState("redirecting");
    const [switchHref, setSwitchHref] = useState(() => buildBolmsoLoginUrl({ ...themeOptions, hubOrigin }));
    useEffect(() => {
        if (typeof window === "undefined")
            return;
        let active = true;
        const params = new URLSearchParams(window.location.search);
        const isNotAdmin = params.get("error") === "not-admin";
        const rawNext = params.get("next");
        const rawMode = params.get("mode");
        const mode = rawMode === "signup" || rawMode === "forgot"
            ? rawMode
            : rawMode === "signin"
                ? "signin"
                : defaultMode;
        clearBrowserHostOnlySupabaseCookies(false);
        const targetUrl = resolveTargetUrl(rawNext, defaultNext);
        if (isNotAdmin) {
            const loginUrl = buildBolmsoLoginUrl({
                ...themeOptions,
                mode,
                nextUrl: targetUrl,
                hubOrigin,
            });
            setSwitchHref(buildBolmsoLogoutUrl(loginUrl, hubOrigin));
            setStatus("not-admin");
            return;
        }
        const redirectNow = () => {
            if (!active)
                return;
            window.location.replace(buildBolmsoLoginUrl({
                ...themeOptions,
                mode,
                nextUrl: targetUrl,
                hubOrigin,
            }));
        };
        if (checkExistingSession) {
            const supabase = getBolmsoSupabaseClient();
            if (supabase) {
                supabase.auth
                    .getUser()
                    .then(({ data }) => {
                    if (!active)
                        return;
                    if (data.user) {
                        if (onExistingSession) {
                            onExistingSession(rawNext || defaultNext);
                        }
                        else {
                            window.location.replace(targetUrl);
                        }
                        return;
                    }
                    redirectNow();
                })
                    .catch(() => {
                    redirectNow();
                });
                return () => {
                    active = false;
                };
            }
        }
        redirectNow();
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultNext, defaultMode, hubOrigin, checkExistingSession]);
    if (status === "not-admin") {
        if (renderNotAdmin)
            return _jsx(_Fragment, { children: renderNotAdmin({ switchHref }) });
        return (_jsxs("div", { className: "mx-auto flex max-w-sm flex-col gap-5 px-6 py-24 text-center", children: [_jsx("h1", { className: "text-2xl font-semibold", children: "Admin access required" }), _jsx("p", { className: "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700", children: "This bolmso.app account is not authorized for admin access." }), _jsx("a", { href: switchHref, className: "inline-flex items-center justify-center rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition hover:opacity-90", children: "Switch bolmso.app account" })] }));
    }
    if (renderRedirecting)
        return _jsx(_Fragment, { children: renderRedirecting() });
    return (_jsxs("div", { className: "mx-auto flex max-w-sm flex-col gap-3 px-6 py-24 text-center", children: [_jsx("h1", { className: "text-xl font-semibold", children: "Redirecting to bolmso.app login\u2026" }), _jsx("p", { className: "text-sm opacity-70", children: typeof window !== "undefined" && isBolmsoHostname(window.location.hostname)
                    ? "Opening the shared bolmso.app sign-in page."
                    : "Connecting to bolmso.app sign-in." })] }));
}
//# sourceMappingURL=client.js.map