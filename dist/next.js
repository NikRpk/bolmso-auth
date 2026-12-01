import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { analyzeSupabaseAuthCookies, appendHostOnlySupabaseCookieClears, applySupabaseCookiesToResponse, getBolmsoCookieOptions, isBolmsoHostname, } from "./cookies.js";
export * from "./cookies.js";
export * from "./urls.js";
export function redirectPreservingCookies(url, source) {
    const redirect = NextResponse.redirect(url);
    for (const header of source.headers.getSetCookie()) {
        redirect.headers.append("Set-Cookie", header);
    }
    return redirect;
}
export async function updateBolmsoSession(request) {
    let response = NextResponse.next({ request });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
        return { response, user: null };
    }
    const host = request.headers.get("x-forwarded-host") ??
        request.headers.get("host") ??
        request.nextUrl.hostname;
    const cookieOptions = getBolmsoCookieOptions(host);
    const { candidates, authCookieNames, hasAmbiguousAuthCookies } = analyzeSupabaseAuthCookies(request.headers.get("cookie"), request.cookies.getAll());
    if (!hasAmbiguousAuthCookies) {
        const supabase = createServerClient(url, anonKey, {
            cookieOptions,
            cookies: {
                getAll: () => candidates[0],
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
                    response = NextResponse.next({ request });
                    applySupabaseCookiesToResponse(response.headers, (name, value, options) => response.cookies.set(name, value, options), cookiesToSet);
                },
            },
        });
        const { data: { user }, } = await supabase.auth.getUser();
        return { response, user };
    }
    let matchedUser = null;
    let lastBuffered = [];
    for (const candidateCookies of candidates) {
        const buffered = [];
        const supabase = createServerClient(url, anonKey, {
            cookieOptions,
            cookies: {
                getAll: () => candidateCookies,
                setAll(cookiesToSet) {
                    buffered.push(...cookiesToSet);
                },
            },
        });
        const { data: { user }, } = await supabase.auth.getUser();
        lastBuffered = buffered;
        if (user) {
            matchedUser = user;
            if (buffered.length > 0) {
                applySupabaseCookiesToResponse(response.headers, (name, value, options) => response.cookies.set(name, value, options), buffered);
            }
            if (isBolmsoHostname(host) && authCookieNames.length > 0) {
                appendHostOnlySupabaseCookieClears(response.headers, authCookieNames, cookieOptions.secure);
            }
            break;
        }
    }
    if (!matchedUser) {
        if (lastBuffered.length > 0) {
            applySupabaseCookiesToResponse(response.headers, (name, value, options) => response.cookies.set(name, value, options), lastBuffered);
        }
        if (isBolmsoHostname(host) && authCookieNames.length > 0) {
            appendHostOnlySupabaseCookieClears(response.headers, authCookieNames, cookieOptions.secure);
        }
    }
    return { response, user: matchedUser };
}
//# sourceMappingURL=next.js.map