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
    getUser: () => Promise<{ data: { user: User | null }; error?: unknown }>;
    updateUser?: (attrs: { data: Record<string, unknown> }) => Promise<{ error?: unknown }>;
  };
  from: (table: string) => any;
};

export function resolveBolmsoDisplayName(
  rawUser: Pick<User, "email" | "user_metadata">,
  profile?: Partial<BolmsoPublicUser> | null,
): string {
  const meta = (rawUser.user_metadata ?? {}) as Record<string, unknown>;
  const candidates = [
    profile?.display_name,
    typeof meta.display_name === "string" ? meta.display_name : undefined,
    typeof meta.full_name === "string" ? meta.full_name : undefined,
    typeof meta.name === "string" ? meta.name : undefined,
    rawUser.email?.split("@")[0],
  ];
  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "User";
}

function normalizeLanguage(raw: unknown): BolmsoLanguage | undefined {
  if (typeof raw !== "string") return undefined;
  const lower = raw.toLowerCase();
  if (lower === "en" || lower === "nl" || lower === "de") return lower;
  return undefined;
}

/**
 * Loads the shared `public.users` row for the current (or provided) auth user,
 * lazily ensuring a `public.users` row exists so every bolmso.app sub-site
 * shares the same user record.
 */
export async function getBolmsoUserProfile(
  supabase: SupabaseLike,
  rawUser?: User | null,
): Promise<BolmsoUserProfile | null> {
  let user = rawUser ?? null;
  if (!user) {
    const { data } = await supabase.auth.getUser();
    user = data.user ?? null;
  }
  if (!user) return null;

  let profile: BolmsoPublicUser | null = null;
  try {
    const { data, error } = await supabase
      .from("users")
      .select("id, email, display_name, avatar_url, preferred_language")
      .eq("id", user.id)
      .maybeSingle();

    if (!error && data) {
      profile = data as BolmsoPublicUser;
    } else if (error) {
      // Fallback if preferred_language column isn't present in an older schema
      const { data: basic } = await supabase
        .from("users")
        .select("id, email, display_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (basic) profile = basic as BolmsoPublicUser;
    }
  } catch {
    // Ignore table lookup failures; fallback to auth metadata below
  }

  const displayName = resolveBolmsoDisplayName(user, profile);

  if (!profile) {
    try {
      await supabase.from("users").upsert(
        {
          id: user.id,
          email: user.email ?? null,
          display_name: displayName,
        },
        { onConflict: "id", ignoreDuplicates: true },
      );
    } catch {
      // Best-effort self-heal (RLS or read-only client may disallow)
    }
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: user.id,
    email: user.email ?? profile?.email ?? null,
    displayName,
    avatarUrl: profile?.avatar_url ?? (typeof meta.avatar_url === "string" ? meta.avatar_url : null),
    preferredLanguage:
      normalizeLanguage(profile?.preferred_language) ??
      normalizeLanguage(meta.preferred_language),
  };
}

/**
 * Updates the shared `public.users` profile and syncs `auth.users` metadata
 * so changes propagate to all `*.bolmso.app` sub-sites.
 */
export async function updateBolmsoUserProfile(
  supabase: SupabaseLike,
  userId: string,
  updates: BolmsoProfileUpdate,
): Promise<{ error: string | null }> {
  const rowPatch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  const metaPatch: Record<string, unknown> = {};

  if (updates.displayName !== undefined) {
    const clean = updates.displayName.trim();
    rowPatch.display_name = clean;
    metaPatch.display_name = clean;
    metaPatch.full_name = clean;
    metaPatch.name = clean;
  }
  if (updates.avatarUrl !== undefined) {
    rowPatch.avatar_url = updates.avatarUrl;
    metaPatch.avatar_url = updates.avatarUrl;
  }
  if (updates.preferredLanguage !== undefined) {
    rowPatch.preferred_language = updates.preferredLanguage;
    metaPatch.preferred_language = updates.preferredLanguage;
  }

  try {
    const { error: dbErr } = await supabase
      .from("users")
      .update(rowPatch)
      .eq("id", userId);
    if (dbErr) {
      return { error: dbErr.message ?? "Could not update user profile." };
    }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not update user profile." };
  }

  if (supabase.auth.updateUser && Object.keys(metaPatch).length > 0) {
    try {
      await supabase.auth.updateUser({ data: metaPatch });
    } catch {
      // Best-effort auth metadata sync
    }
  }

  return { error: null };
}

export async function listBolmsoPublicUsers(
  supabase: SupabaseLike,
  userIds?: string[],
): Promise<BolmsoPublicUser[]> {
  try {
    let query = supabase
      .from("users")
      .select("id, email, display_name, avatar_url");
    if (userIds && userIds.length > 0) {
      query = query.in("id", userIds);
    }
    const { data, error } = await query;
    if (error || !Array.isArray(data)) return [];
    return data as BolmsoPublicUser[];
  } catch {
    return [];
  }
}

export function getBolmsoAdminEmails(rawAllowlist = process.env.ADMIN_EMAILS): string[] {
  return (rawAllowlist ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isBolmsoAdminEmail(
  email: string | null | undefined,
  rawAllowlist = process.env.ADMIN_EMAILS,
): boolean {
  if (!email) return false;
  return getBolmsoAdminEmails(rawAllowlist).includes(email.trim().toLowerCase());
}

export async function checkBolmsoAdminAccess(options: {
  email: string | null | undefined;
  rawAllowlist?: string;
  supabaseAdmin?: SupabaseLike;
  tableName?: string;
}): Promise<boolean> {
  if (!options.email) return false;
  const normalized = options.email.trim().toLowerCase();
  if (isBolmsoAdminEmail(normalized, options.rawAllowlist)) {
    return true;
  }
  if (!options.supabaseAdmin || !options.tableName) {
    return false;
  }
  try {
    const { data, error } = await options.supabaseAdmin
      .from(options.tableName)
      .select("id")
      .ilike("email", normalized)
      .limit(1);
    if (error) return false;
    return Boolean(Array.isArray(data) && data.length > 0);
  } catch {
    return false;
  }
}
