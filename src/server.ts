import { createServerClient } from "@supabase/ssr";
import {
  createClient as createServiceClient,
  type EmailOtpType,
  type User,
} from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBolmsoCookieOptions, type CookieEntry } from "./cookies.js";

export * from "./cookies.js";
export * from "./urls.js";

export async function createBolmsoServerClient<Database = any>() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  const cookieStore = await cookies();
  const headerStore = await headers();
  const host =
    headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? undefined;
  const cookieOptions = getBolmsoCookieOptions(host);

  return createServerClient<Database>(url, anonKey, {
    cookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieEntry[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components cannot mutate cookies directly; middleware refreshes them.
        }
      },
    },
  });
}

export function createBolmsoAdminClient<Database = any>() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  return createServiceClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function createBolmsoPublicClient<Database = any>() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return createServiceClient<Database>(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function isEnvAdminEmail(
  email: string | null | undefined,
  rawAllowlist = process.env.ADMIN_EMAILS,
): boolean {
  if (!email) return false;
  const list = (rawAllowlist ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export interface HandleCallbackOptions {
  defaultNext?: string;
  resolveRedirect?: (rawNext: string | null) => string;
  errorRedirectPath?: string;
  onSuccess?: (ctx: {
    user: User | null;
    response: NextResponse;
    request: Request;
  }) => Promise<void> | void;
}

export async function handleBolmsoAuthCallback(
  request: Request,
  options: HandleCallbackOptions = {},
): Promise<NextResponse> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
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
        if (rawNext) resetUrl.searchParams.set("next", safeNext);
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
  if (rawNext) failUrl.searchParams.set("next", safeNext);
  return NextResponse.redirect(failUrl);
}
