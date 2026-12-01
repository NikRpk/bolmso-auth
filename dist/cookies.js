export const BOLMSO_ROOT_DOMAIN = "bolmso.app";
export const SUPABASE_AUTH_COOKIE_RE = /^sb-[a-z0-9-]+-auth-token(?:\.\d+)?$/i;
export function isBolmsoHostname(hostname) {
    if (!hostname)
        return false;
    const clean = hostname.split(":")[0].toLowerCase();
    return clean === BOLMSO_ROOT_DOMAIN || clean.endsWith(`.${BOLMSO_ROOT_DOMAIN}`);
}
export function getBolmsoCookieOptions(hostname) {
    const effectiveHost = hostname ??
        (typeof window !== "undefined" ? window.location.hostname : undefined);
    const useRootDomain = isBolmsoHostname(effectiveHost);
    const cleanHost = effectiveHost?.split(":")[0].toLowerCase();
    const isLocalHost = cleanHost === "localhost" || cleanHost === "127.0.0.1";
    const isHttps = typeof window !== "undefined" ? window.location.protocol === "https:" : false;
    return {
        ...(useRootDomain ? { domain: `.${BOLMSO_ROOT_DOMAIN}` } : {}),
        path: "/",
        sameSite: "lax",
        secure: useRootDomain ||
            (isLocalHost ? isHttps : process.env.NODE_ENV === "production"),
    };
}
export function applySupabaseCookiesToResponse(headers, setCookie, cookiesToSet) {
    for (const { name, value, options } of cookiesToSet) {
        setCookie(name, value, options);
    }
    // Next.js ResponseCookies deduplicates by name, so a domain-scoped entry
    // overwrites a host-only clear for the same name. Append any shadowed
    // host-only clears directly afterwards so legacy subdomain cookies are removed.
    const domainNames = new Set(cookiesToSet.filter(({ options }) => Boolean(options?.domain)).map(({ name }) => name));
    for (const { name, value, options } of cookiesToSet) {
        if (value === "" && !options?.domain && domainNames.has(name)) {
            const path = options?.path || "/";
            const secure = options?.secure ? "; Secure" : "";
            headers.append("Set-Cookie", `${name}=; Path=${path}; Max-Age=0; SameSite=Lax${secure}`);
        }
    }
}
function getAuthBaseKey(name) {
    return name.replace(/\.\d+$/, "");
}
export function parseRawCookieHeader(cookieHeader) {
    if (!cookieHeader)
        return [];
    const entries = [];
    for (const part of cookieHeader.split(";")) {
        const eqIdx = part.indexOf("=");
        if (eqIdx === -1)
            continue;
        const name = part.slice(0, eqIdx).trim();
        if (!name)
            continue;
        const rawValue = part.slice(eqIdx + 1).trim();
        let value = rawValue;
        if (rawValue.includes("%")) {
            try {
                value = decodeURIComponent(rawValue);
            }
            catch {
                value = rawValue;
            }
        }
        entries.push({ name, value });
    }
    return entries;
}
export function analyzeSupabaseAuthCookies(rawCookieHeader, fallbackCookies) {
    const rawCookies = parseRawCookieHeader(rawCookieHeader);
    const byName = new Map();
    const baseVariants = new Map();
    for (const { name, value } of rawCookies) {
        if (!SUPABASE_AUTH_COOKIE_RE.test(name))
            continue;
        const existing = byName.get(name);
        if (existing) {
            existing.push(value);
        }
        else {
            byName.set(name, [value]);
        }
        const base = getAuthBaseKey(name);
        const info = baseVariants.get(base) ?? { hasUnchunked: false, hasChunked: false };
        if (name === base) {
            info.hasUnchunked = true;
        }
        else {
            info.hasChunked = true;
        }
        baseVariants.set(base, info);
    }
    const authCookieNames = Array.from(byName.keys());
    const hasDuplicates = Array.from(byName.values()).some((vals) => vals.length > 1);
    const hasMixedChunks = Array.from(baseVariants.values()).some((info) => info.hasUnchunked && info.hasChunked);
    const hasAmbiguousAuthCookies = hasDuplicates || hasMixedChunks;
    if (!hasAmbiguousAuthCookies) {
        return {
            candidates: [fallbackCookies],
            authCookieNames,
            hasAmbiguousAuthCookies: false,
        };
    }
    const nonAuth = fallbackCookies.filter((c) => !SUPABASE_AUTH_COOKIE_RE.test(c.name));
    const firstAuth = authCookieNames.map((name) => ({
        name,
        value: byName.get(name)[0],
    }));
    const lastAuth = authCookieNames.map((name) => {
        const vals = byName.get(name);
        return { name, value: vals[vals.length - 1] };
    });
    const rawCandidates = [
        fallbackCookies,
        [...nonAuth, ...firstAuth],
        [...nonAuth, ...lastAuth],
    ];
    if (hasMixedChunks) {
        for (const baseAuth of [firstAuth, lastAuth]) {
            const onlyChunked = baseAuth.filter((c) => {
                const base = getAuthBaseKey(c.name);
                return !(baseVariants.get(base)?.hasUnchunked &&
                    baseVariants.get(base)?.hasChunked &&
                    c.name === base);
            });
            const onlyUnchunked = baseAuth.filter((c) => {
                const base = getAuthBaseKey(c.name);
                return !(baseVariants.get(base)?.hasUnchunked &&
                    baseVariants.get(base)?.hasChunked &&
                    c.name !== base);
            });
            rawCandidates.push([...nonAuth, ...onlyChunked], [...nonAuth, ...onlyUnchunked]);
        }
    }
    const seen = new Set();
    const candidates = [];
    for (const cand of rawCandidates) {
        const sig = cand.map((c) => `${c.name}=${c.value}`).join("\n");
        if (seen.has(sig))
            continue;
        seen.add(sig);
        candidates.push(cand);
    }
    return {
        candidates,
        authCookieNames,
        hasAmbiguousAuthCookies: true,
    };
}
export function appendHostOnlySupabaseCookieClears(headers, authCookieNames, secure) {
    const secureAttr = secure ? "; Secure" : "";
    for (const name of authCookieNames) {
        headers.append("Set-Cookie", `${name}=; Path=/; Max-Age=0; SameSite=Lax${secureAttr}`);
    }
}
export function clearBrowserHostOnlySupabaseCookies(onlyIfDuplicate = false) {
    if (typeof window === "undefined" || typeof document === "undefined")
        return false;
    if (!isBolmsoHostname(window.location.hostname))
        return false;
    const counts = new Map();
    const baseVariants = new Map();
    for (const part of document.cookie.split(";")) {
        const eqIdx = part.indexOf("=");
        if (eqIdx === -1)
            continue;
        const rawName = part.slice(0, eqIdx).trim();
        if (!SUPABASE_AUTH_COOKIE_RE.test(rawName))
            continue;
        counts.set(rawName, (counts.get(rawName) ?? 0) + 1);
        const base = getAuthBaseKey(rawName);
        const info = baseVariants.get(base) ?? { hasUnchunked: false, hasChunked: false };
        if (rawName === base) {
            info.hasUnchunked = true;
        }
        else {
            info.hasChunked = true;
        }
        baseVariants.set(base, info);
    }
    let cleared = false;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    for (const [name, count] of counts) {
        const base = getAuthBaseKey(name);
        const info = baseVariants.get(base);
        const hasConflict = count >= 2 || Boolean(info?.hasUnchunked && info?.hasChunked);
        if (onlyIfDuplicate && !hasConflict)
            continue;
        document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
        cleared = true;
    }
    return cleared;
}
//# sourceMappingURL=cookies.js.map