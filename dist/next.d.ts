import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
export * from "./cookies.js";
export * from "./urls.js";
export declare function redirectPreservingCookies(url: URL | string, source: NextResponse): NextResponse;
export declare function updateBolmsoSession(request: NextRequest): Promise<{
    response: NextResponse;
    user: User | null;
}>;
//# sourceMappingURL=next.d.ts.map