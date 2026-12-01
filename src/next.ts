import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  analyzeSupabaseAuthCookies,
  appendHostOnlySupabaseCookieClears,
  applySupabaseCookiesToResponse,
  getBolmsoCookieOptions,
  isBolmsoHostname,
  type CookieEntry,
} from "./cookies.js";

export * from "./cookies.js";
export * from "./urls.js";

export function redirectPreservingCookies(
  url: URL | string,
  source: NextResponse,
): NextResponse {
  const redirect = NextResponse.redirect(url);
  for (const header of source.headers.getSetCookie()) {
    redirect.headers.append("Set-Cookie", header);
  }
  return redirect;
}

export async function updateBolmsoSession(request: NextRequest): Promise<{
  response: NextResponse;
  user: User | null;
}> {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { response, user: null };
  }

  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.hostname;
  const cookieOptions = getBolmsoCookieOptions(host);

  const { candidates, authCookieNames, hasAmbiguousAuthCookies } =
    analyzeSupabaseAuthCookies(
      request.headers.get("cookie"),
      request.cookies.getAll(),
    );

  if (!hasAmbiguousAuthCookies) {
    const supabase = createServerClient(url, anonKey, {
      cookieOptions,
      cookies: {
        getAll: () => candidates[0],
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          applySupabaseCookiesToResponse(
            response.headers,
            (name, value, options) => response.cookies.set(name, value, options),
            cookiesToSet as CookieEntry[],
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();
    return { response, user };
  }

  let matchedUser: User | null = null;
  let lastBuffered: CookieEntry[] = [];

  for (const candidateCookies of candidates) {
    const buffered: CookieEntry[] = [];
    const supabase = createServerClient(url, anonKey, {
      cookieOptions,
      cookies: {
        getAll: () => candidateCookies,
        setAll(cookiesToSet) {
          buffered.push(...(cookiesToSet as CookieEntry[]));
        },
      },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser();
    lastBuffered = buffered;

    if (user) {
      matchedUser = user;
      if (buffered.length > 0) {
        applySupabaseCookiesToResponse(
          response.headers,
          (name, value, options) => response.cookies.set(name, value, options),
          buffered,
        );
      }
      if (isBolmsoHostname(host) && authCookieNames.length > 0) {
        appendHostOnlySupabaseCookieClears(
          response.headers,
          authCookieNames,
          cookieOptions.secure,
        );
      }
      break;
    }
  }

  if (!matchedUser) {
    if (lastBuffered.length > 0) {
      applySupabaseCookiesToResponse(
        response.headers,
        (name, value, options) => response.cookies.set(name, value, options),
        lastBuffered,
      );
    }
    if (isBolmsoHostname(host) && authCookieNames.length > 0) {
      appendHostOnlySupabaseCookieClears(
        response.headers,
        authCookieNames,
        cookieOptions.secure,
      );
    }
  }

  return { response, user: matchedUser };
}
