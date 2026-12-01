import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
export * from "./cookies.js";
export * from "./urls.js";
export * from "./profile.js";
export declare const DEFAULT_ROBOTS_HEADER = "noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai";
export declare const AI_ONLY_ROBOTS_HEADER = "noai, noimageai";
export declare const BLOCKED_BOT_PATTERN: RegExp;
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
export declare function isBlockedBotUserAgent(userAgent: string | null | undefined, pattern?: RegExp): boolean;
export declare function applyBolmsoSecurityHeaders(response: NextResponse, options?: SecurityHeadersOptions): NextResponse;
export declare function createBlockedBotResponse(robotsTag?: string): NextResponse;
export declare function redirectPreservingCookies(url: URL | string, source: NextResponse): NextResponse;
export declare function updateBolmsoSession(request: NextRequest, options?: UpdateBolmsoSessionOptions): Promise<{
    response: NextResponse;
    user: User | null;
    blocked: boolean;
}>;
//# sourceMappingURL=next.d.ts.map