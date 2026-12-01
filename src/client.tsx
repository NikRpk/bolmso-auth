"use client";

import React, { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import {
  clearBrowserHostOnlySupabaseCookies,
  getBolmsoCookieOptions,
  isBolmsoHostname,
} from "./cookies.js";
import {
  getBolmsoUserProfile,
  updateBolmsoUserProfile,
  type BolmsoProfileUpdate,
  type BolmsoUserProfile,
} from "./profile.js";
import {
  buildBolmsoAccountUrl,
  buildBolmsoLoginUrl,
  buildBolmsoLogoutUrl,
  type BolmsoThemeOptions,
} from "./urls.js";

export * from "./cookies.js";
export * from "./urls.js";
export * from "./profile.js";

export function createBolmsoBrowserClient<Database = any>() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  clearBrowserHostOnlySupabaseCookies(true);
  return createBrowserClient<Database>(url, anonKey, {
    cookieOptions: getBolmsoCookieOptions(),
  });
}

let sharedClient: ReturnType<typeof createBrowserClient> | null = null;

export function getBolmsoSupabaseClient() {
  if (sharedClient) return sharedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  clearBrowserHostOnlySupabaseCookies(true);
  sharedClient = createBrowserClient(url, anonKey, {
    cookieOptions: getBolmsoCookieOptions(),
  });
  return sharedClient;
}

export function useBolmsoAuth() {
  const [user, setUser] = useState<BolmsoUserProfile | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getBolmsoSupabaseClient()));

  useEffect(() => {
    const supabase = getBolmsoSupabaseClient();
    if (!supabase) return;

    let active = true;

    async function hydrateUser(rawUser: User | null) {
      if (!rawUser) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      const profile = await getBolmsoUserProfile(supabase!, rawUser);
      if (!active) return;
      setUser(profile);
      setLoading(false);
    }

    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      hydrateUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      hydrateUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const updateProfile = async (updates: BolmsoProfileUpdate) => {
    const supabase = getBolmsoSupabaseClient();
    if (!supabase || !user) return { error: "Not signed in." };
    const result = await updateBolmsoUserProfile(supabase, user.id, updates);
    if (!result.error) {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              displayName:
                updates.displayName !== undefined
                  ? updates.displayName.trim() || prev.displayName
                  : prev.displayName,
              avatarUrl:
                updates.avatarUrl !== undefined ? updates.avatarUrl : prev.avatarUrl,
              preferredLanguage:
                updates.preferredLanguage !== undefined
                  ? updates.preferredLanguage
                  : prev.preferredLanguage,
            }
          : prev,
      );
    }
    return result;
  };

  const signOut = async () => {
    clearBrowserHostOnlySupabaseCookies(false);
    const supabase = getBolmsoSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  return { user, loading, signOut, updateProfile };
}

export interface BolmsoAuthButtonProps extends BolmsoThemeOptions {
  nextUrl?: string;
  hubOrigin?: string;
  showSignUp?: boolean;
  showAccountLink?: boolean;
  className?: string;
}

export function BolmsoAuthButton({
  nextUrl,
  hubOrigin,
  showSignUp = true,
  showAccountLink = true,
  className = "",
  ...themeOptions
}: BolmsoAuthButtonProps) {
  const { user, loading, signOut } = useBolmsoAuth();
  const currentUrl =
    nextUrl ??
    (typeof window !== "undefined" ? window.location.href : undefined);

  const signInHref = buildBolmsoLoginUrl({
    ...themeOptions,
    mode: "signin",
    nextUrl: currentUrl,
    hubOrigin,
  });

  const signUpHref = buildBolmsoLoginUrl({
    ...themeOptions,
    mode: "signup",
    nextUrl: currentUrl,
    hubOrigin,
  });

  const accountHref = buildBolmsoAccountUrl({
    ...themeOptions,
    nextUrl: currentUrl,
    hubOrigin,
  });

  if (loading) {
    return (
      <div className={`inline-flex items-center gap-2 text-xs opacity-60 ${className}`}>
        <span>&bull;&bull;&bull;</span>
      </div>
    );
  }

  if (user) {
    const initials = user.displayName
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const identity = (
      <span className="inline-flex items-center gap-2 font-medium">
        <span
          style={
            themeOptions.accent
              ? { backgroundColor: themeOptions.accent, color: "#ffffff" }
              : undefined
          }
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
        >
          {initials}
        </span>
        <span>{user.displayName}</span>
      </span>
    );

    return (
      <div className={`inline-flex items-center gap-2.5 text-sm ${className}`}>
        {showAccountLink ? (
          <a href={accountHref} title="Account settings" className="hover:opacity-80">
            {identity}
          </a>
        ) : (
          identity
        )}
        <button type="button" onClick={signOut} className="btn btn-outline">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 text-sm ${className}`}>
      <a href={signInHref} className="btn btn-outline">
        Sign in
      </a>
      {showSignUp && (
        <a href={signUpHref} className="btn btn-primary">
          Sign up
        </a>
      )}
    </div>
  );
}

export interface BolmsoLoginRedirectProps extends BolmsoThemeOptions {
  defaultNext?: string;
  defaultMode?: "signin" | "signup" | "forgot";
  hubOrigin?: string;
  checkExistingSession?: boolean;
  onExistingSession?: (nextTarget: string) => void;
  renderRedirecting?: () => React.ReactNode;
  renderNotAdmin?: (props: { switchHref: string }) => React.ReactNode;
}

function resolveTargetUrl(rawNext: string | null, defaultNext: string): string {
  const chosen = rawNext || defaultNext;
  if (chosen.startsWith("http")) return chosen;
  const path = chosen.startsWith("/") ? chosen : `/${chosen}`;
  return `${window.location.origin}${path}`;
}

export function BolmsoLoginRedirect({
  defaultNext = "/",
  defaultMode = "signin",
  hubOrigin,
  checkExistingSession = false,
  onExistingSession,
  renderRedirecting,
  renderNotAdmin,
  ...themeOptions
}: BolmsoLoginRedirectProps) {
  const [status, setStatus] = useState<"redirecting" | "not-admin">("redirecting");
  const [switchHref, setSwitchHref] = useState<string>(() =>
    buildBolmsoLoginUrl({ ...themeOptions, hubOrigin }),
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;

    const params = new URLSearchParams(window.location.search);
    const isNotAdmin = params.get("error") === "not-admin";
    const rawNext = params.get("next");
    const rawMode = params.get("mode");
    const mode =
      rawMode === "signup" || rawMode === "forgot"
        ? rawMode
        : rawMode === "signin"
          ? "signin"
          : defaultMode;

    clearBrowserHostOnlySupabaseCookies(false);

    const targetUrl = resolveTargetUrl(rawNext, defaultNext);

    if (isNotAdmin) {
      const loginUrl = buildBolmsoLoginUrl({
        ...themeOptions,
        mode,
        nextUrl: targetUrl,
        hubOrigin,
      });
      setSwitchHref(buildBolmsoLogoutUrl(loginUrl, hubOrigin));
      setStatus("not-admin");
      return;
    }

    const redirectNow = () => {
      if (!active) return;
      window.location.replace(
        buildBolmsoLoginUrl({
          ...themeOptions,
          mode,
          nextUrl: targetUrl,
          hubOrigin,
        }),
      );
    };

    if (checkExistingSession) {
      const supabase = getBolmsoSupabaseClient();
      if (supabase) {
        supabase.auth
          .getUser()
          .then(({ data }: { data: { user: User | null } }) => {
            if (!active) return;
            if (data.user) {
              if (onExistingSession) {
                onExistingSession(rawNext || defaultNext);
              } else {
                window.location.replace(targetUrl);
              }
              return;
            }
            redirectNow();
          })
          .catch(() => {
            redirectNow();
          });
        return () => {
          active = false;
        };
      }
    }

    redirectNow();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultNext, defaultMode, hubOrigin, checkExistingSession]);

  if (status === "not-admin") {
    if (renderNotAdmin) return <>{renderNotAdmin({ switchHref })}</>;

    return (
      <div className="mx-auto flex max-w-sm flex-col gap-5 px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold">Admin access required</h1>
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          This bolmso.app account is not authorized for admin access.
        </p>
        <a
          href={switchHref}
          className="inline-flex items-center justify-center rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
        >
          Switch bolmso.app account
        </a>
      </div>
    );
  }

  if (renderRedirecting) return <>{renderRedirecting()}</>;

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-3 px-6 py-24 text-center">
      <h1 className="text-xl font-semibold">Redirecting to bolmso.app login…</h1>
      <p className="text-sm opacity-70">
        {typeof window !== "undefined" && isBolmsoHostname(window.location.hostname)
          ? "Opening the shared bolmso.app sign-in page."
          : "Connecting to bolmso.app sign-in."}
      </p>
    </div>
  );
}
