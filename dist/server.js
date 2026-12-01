import { createServerClient } from "@supabase/ssr";
import { createClient as createServiceClient, } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBolmsoCookieOptions } from "./cookies.js";
export * from "./cookies.js";
export * from "./urls.js";
export async function createBolmsoServerClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
    }
    const cookieStore = await cookies();
    const headerStore = await headers();
    const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? undefined;
    const cookieOptions = getBolmsoCookieOptions(host);
    return createServerClient(url, anonKey, {
        cookieOptions,
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
                }
                catch {
                    // Server Components cannot mutate cookies directly; middleware refreshes them.
                }
            },
        },
    });
}
export function createBolmsoAdminClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceRoleKey) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    }
    return createServiceClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}
export function createBolmsoPublicClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
    }
    return createServiceClient(url, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}
export function isEnvAdminEmail(email, rawAllowlist = process.env.ADMIN_EMAILS) {
    if (!email)
        return false;
    const list = (rawAllowlist ?? "")
        .split(",")
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean);
    return list.includes(email.trim().toLowerCase());
}
export async function handleBolmsoAuthCallback(request, options = {}) {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const tokenHash = url.searchParams.get("token_hash");
    const type = url.searchParams.get("type");
    const rawNext = url.searchParams.get("next");
    const defaultNext = options.defaultNext ?? "/";
    const safeNext = options.resolveRedirect
        ? options.resolveRedirect(rawNext)
        : rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
            ? rawNext
            : defaultNext;
    const supabase = await createBolmsoServerClient();
    if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            const target = safeNext.startsWith("http")
                ? safeNext
                : new URL(safeNext, url.origin);
            const response = NextResponse.redirect(target);
            if (options.onSuccess) {
                await options.onSuccess({
                    user: data.user ?? null,
                    response,
                    request,
                });
            }
            return response;
        }
    }
    if (tokenHash && type) {
        const { data, error } = await supabase.auth.verifyOtp({
            type,
            token_hash: tokenHash,
        });
        if (!error) {
            if (type === "recovery" && !safeNext.includes("reset-password")) {
                const resetUrl = new URL("/reset-password", url.origin);
                if (rawNext)
                    resetUrl.searchParams.set("next", safeNext);
                return NextResponse.redirect(resetUrl);
            }
            const target = safeNext.startsWith("http")
                ? safeNext
                : new URL(safeNext, url.origin);
            const response = NextResponse.redirect(target);
            if (options.onSuccess) {
                await options.onSuccess({
                    user: data.user ?? null,
                    response,
                    request,
                });
            }
            return response;
        }
    }
    const errorPath = options.errorRedirectPath ?? "/login?error=auth-callback-failed";
    const failUrl = new URL(errorPath, url.origin);
    if (rawNext)
        failUrl.searchParams.set("next", safeNext);
    return NextResponse.redirect(failUrl);
}
//# sourceMappingURL=server.js.map