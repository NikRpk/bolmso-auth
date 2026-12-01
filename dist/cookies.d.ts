export declare const BOLMSO_ROOT_DOMAIN = "bolmso.app";
export declare const SUPABASE_AUTH_COOKIE_RE: RegExp;
export type CookieEntry = {
    name: string;
    value: string;
    options?: {
        domain?: string;
        path?: string;
        maxAge?: number;
        expires?: Date;
        httpOnly?: boolean;
        secure?: boolean;
        sameSite?: boolean | "lax" | "strict" | "none";
    };
};
export declare function isBolmsoHostname(hostname?: string | null): boolean;
export declare function getBolmsoCookieOptions(hostname?: string | null): {
    path: string;
    sameSite: "lax";
    secure: boolean;
    domain?: string | undefined;
};
export declare function applySupabaseCookiesToResponse(headers: Headers, setCookie: (name: string, value: string, options?: CookieEntry["options"]) => void, cookiesToSet: CookieEntry[]): void;
export declare function parseRawCookieHeader(cookieHeader?: string | null): Array<{
    name: string;
    value: string;
}>;
export declare function analyzeSupabaseAuthCookies(rawCookieHeader: string | null, fallbackCookies: Array<{
    name: string;
    value: string;
}>): {
    candidates: Array<Array<{
        name: string;
        value: string;
    }>>;
    authCookieNames: string[];
    hasAmbiguousAuthCookies: boolean;
};
export declare function appendHostOnlySupabaseCookieClears(headers: Headers, authCookieNames: string[], secure: boolean): void;
export declare function clearBrowserHostOnlySupabaseCookies(onlyIfDuplicate?: boolean): boolean;
//# sourceMappingURL=cookies.d.ts.map