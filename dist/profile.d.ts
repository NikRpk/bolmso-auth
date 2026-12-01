import type { User } from "@supabase/supabase-js";
export type BolmsoLanguage = "en" | "nl" | "de";
export interface BolmsoPublicUser {
    id: string;
    email: string | null;
    display_name: string | null;
    avatar_url: string | null;
    preferred_language?: BolmsoLanguage | null;
    updated_at?: string | null;
}
export interface BolmsoUserProfile {
    id: string;
    email: string | null;
    displayName: string;
    avatarUrl: string | null;
    preferredLanguage?: BolmsoLanguage;
}
export interface BolmsoProfileUpdate {
    displayName?: string;
    avatarUrl?: string | null;
    preferredLanguage?: BolmsoLanguage;
}
type SupabaseLike = {
    auth: {
        getUser: () => Promise<{
            data: {
                user: User | null;
            };
            error?: unknown;
        }>;
        updateUser?: (attrs: {
            data: Record<string, unknown>;
        }) => Promise<{
            error?: unknown;
        }>;
    };
    from: (table: string) => any;
};
export declare function resolveBolmsoDisplayName(rawUser: Pick<User, "email" | "user_metadata">, profile?: Partial<BolmsoPublicUser> | null): string;
/**
 * Loads the shared `public.users` row for the current (or provided) auth user,
 * lazily ensuring a `public.users` row exists so every bolmso.app sub-site
 * shares the same user record.
 */
export declare function getBolmsoUserProfile(supabase: SupabaseLike, rawUser?: User | null): Promise<BolmsoUserProfile | null>;
/**
 * Updates the shared `public.users` profile and syncs `auth.users` metadata
 * so changes propagate to all `*.bolmso.app` sub-sites.
 */
export declare function updateBolmsoUserProfile(supabase: SupabaseLike, userId: string, updates: BolmsoProfileUpdate): Promise<{
    error: string | null;
}>;
export declare function listBolmsoPublicUsers(supabase: SupabaseLike, userIds?: string[]): Promise<BolmsoPublicUser[]>;
export declare function getBolmsoAdminEmails(rawAllowlist?: string | undefined): string[];
export declare function isBolmsoAdminEmail(email: string | null | undefined, rawAllowlist?: string | undefined): boolean;
export declare function checkBolmsoAdminAccess(options: {
    email: string | null | undefined;
    rawAllowlist?: string;
    supabaseAdmin?: SupabaseLike;
    tableName?: string;
}): Promise<boolean>;
export {};
//# sourceMappingURL=profile.d.ts.map