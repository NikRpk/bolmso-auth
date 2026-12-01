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
export * from "./profile.js";

export const DEFAULT_ROBOTS_HEADER =
  "noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai";

export const AI_ONLY_ROBOTS_HEADER = "noai, noimageai";

export const BLOCKED_BOT_PATTERN =
  /\b(GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-Web|anthropic-ai|CCBot|PerplexityBot|Perplexity-User|Bytespider|Google-Extended|Applebot-Extended|Meta-ExternalAgent|Meta-ExternalFetcher|FacebookBot|Amazonbot|cohere-ai|Diffbot|YouBot|ImagesiftBot|Omgilibot|Timpibot|Scrapy|PetalBot|SemrushBot|AhrefsBot|MJ12bot|DotBot)\b/i;

export interface SecurityHeadersOptions {
  robotsTag?: string | false;
  frameOptions?: "DENY" | "SAMEORIGIN" | false;
  referrerPolicy?: string | false;
  contentTypeOptions?: boolean;
  permissionsPolicy?: string | false;
}

export interface UpdateBolmsoSessionOptions {
  /** Block known AI crawlers / scrapers with HTTP 403 (default: true). */
  blockBots?: boolean;
  /** Custom bot User-Agent regex (defaults to BLOCKED_BOT_PATTERN). */
  botPattern?: RegExp;
  /** Apply standard security headers + optional X-Robots-Tag (default: true). */
  securityHeaders?: boolean | SecurityHeadersOptions;
}

export function isBlockedBotUserAgent(
  userAgent: string | null | undefined,
  pattern: RegExp = BLOCKED_BOT_PATTERN,
): boolean {
  if (!userAgent) return false;
  return pattern.test(userAgent);
}

export function applyBolmsoSecurityHeaders(
  response: NextResponse,
  options: SecurityHeadersOptions = {},
): NextResponse {
  if (options.contentTypeOptions !== false) {
    response.headers.set("X-Content-Type-Options", "nosniff");
  }
  if (options.frameOptions !== false) {
    response.headers.set("X-Frame-Options", options.frameOptions ?? "SAMEORIGIN");
  }
  if (options.referrerPolicy !== false) {
    response.headers.set(
      "Referrer-Policy",
      options.referrerPolicy ?? "strict-origin-when-cross-origin",
    );
  }
  if (options.permissionsPolicy !== false) {
    response.headers.set(
      "Permissions-Policy",
      options.permissionsPolicy ?? "camera=(), microphone=(), geolocation=()",
    );
  }
  if (options.robotsTag !== false) {
    response.headers.set("X-Robots-Tag", options.robotsTag ?? DEFAULT_ROBOTS_HEADER);
  }
  return response;
}

export function createBlockedBotResponse(
  robotsTag: string = DEFAULT_ROBOTS_HEADER,
): NextResponse {
  const res = new NextResponse("Forbidden", {
    status: 403,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
  return applyBolmsoSecurityHeaders(res, { robotsTag });
}

export function redirectPreservingCookies(
  url: URL | string,
  source: NextResponse,
): NextResponse {
  const redirect = NextResponse.redirect(url);
  for (const header of source.headers.getSetCookie()) {
    redirect.headers.append("Set-Cookie", header);
  }
  for (const headerName of [
    "X-Robots-Tag",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
  ]) {
    const val = source.headers.get(headerName);
    if (val) redirect.headers.set(headerName, val);
  }
  return redirect;
}

export async function updateBolmsoSession(
  request: NextRequest,
  options: UpdateBolmsoSessionOptions = {},
): Promise<{
  response: NextResponse;
  user: User | null;
  blocked: boolean;
}> {
  const blockBots = options.blockBots ?? true;
  const securityOpts =
    options.securityHeaders === false
      ? null
      : typeof options.securityHeaders === "object"
        ? options.securityHeaders
        : {};

  if (blockBots) {
    const userAgent = request.headers.get("user-agent") || "";
    if (isBlockedBotUserAgent(userAgent, options.botPattern)) {
      const robotsTag =
        securityOpts && securityOpts.robotsTag !== false
          ? securityOpts.robotsTag ?? DEFAULT_ROBOTS_HEADER
          : DEFAULT_ROBOTS_HEADER;
      return {
        response: createBlockedBotResponse(robotsTag),
        user: null,
        blocked: true,
      };
    }
  }

  let response = NextResponse.next({ request });
  const finalize = (res: NextResponse) =>
    securityOpts ? applyBolmsoSecurityHeaders(res, securityOpts) : res;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { response: finalize(response), user: null, blocked: false };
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
            (name, value, opts) => response.cookies.set(name, value, opts),
            cookiesToSet as CookieEntry[],
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();
    return { response: finalize(response), user, blocked: false };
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
          (name, value, opts) => response.cookies.set(name, value, opts),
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
        (name, value, opts) => response.cookies.set(name, value, opts),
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

  return { response: finalize(response), user: matchedUser, blocked: false };
}
