import { BOLMSO_ROOT_DOMAIN } from "./cookies.js";
export function resolveHubOrigin(explicitOrigin) {
    if (explicitOrigin)
        return explicitOrigin.replace(/\/$/, "");
    if (typeof process !== "undefined" &&
        process.env.NEXT_PUBLIC_BOLMSO_HUB_URL) {
        return process.env.NEXT_PUBLIC_BOLMSO_HUB_URL.replace(/\/$/, "");
    }
    if (typeof window !== "undefined") {
        const host = window.location.hostname.toLowerCase();
        if (host === BOLMSO_ROOT_DOMAIN || host === `www.${BOLMSO_ROOT_DOMAIN}`) {
            return window.location.origin;
        }
    }
    return `https://www.${BOLMSO_ROOT_DOMAIN}`;
}
function appendThemeParams(url, options) {
    const themeKeys = [
        "app",
        "name",
        "tagline",
        "accent",
        "bg",
        "card",
        "border",
        "text",
        "muted",
    ];
    for (const key of themeKeys) {
        const val = options[key];
        if (val)
            url.searchParams.set(key, val);
    }
}
export function buildBolmsoLoginUrl(options = {}) {
    const base = resolveHubOrigin(options.hubOrigin);
    const url = new URL("/login", base);
    if (options.mode && options.mode !== "signin") {
        url.searchParams.set("mode", options.mode);
    }
    const nextTarget = options.nextUrl ??
        (typeof window !== "undefined" ? window.location.href : undefined);
    if (nextTarget) {
        url.searchParams.set("next", nextTarget);
    }
    appendThemeParams(url, options);
    return url.toString();
}
export function buildBolmsoAccountUrl(options = {}) {
    const base = resolveHubOrigin(options.hubOrigin);
    const url = new URL("/account", base);
    const nextTarget = options.nextUrl ??
        (typeof window !== "undefined" ? window.location.href : undefined);
    if (nextTarget) {
        url.searchParams.set("next", nextTarget);
    }
    appendThemeParams(url, options);
    return url.toString();
}
export function buildBolmsoResetPasswordUrl(options = {}) {
    const base = resolveHubOrigin(options.hubOrigin);
    const url = new URL("/reset-password", base);
    const nextTarget = options.nextUrl ??
        (typeof window !== "undefined" ? window.location.href : undefined);
    if (nextTarget) {
        url.searchParams.set("next", nextTarget);
    }
    appendThemeParams(url, options);
    return url.toString();
}
export function buildBolmsoLogoutUrl(nextUrl, hubOrigin) {
    const base = resolveHubOrigin(hubOrigin);
    const url = new URL("/logout", base);
    const target = nextUrl ??
        (typeof window !== "undefined" ? window.location.href : undefined);
    if (target)
        url.searchParams.set("next", target);
    return url.toString();
}
//# sourceMappingURL=urls.js.map