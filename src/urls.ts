import { BOLMSO_ROOT_DOMAIN } from "./cookies.js";

export interface BolmsoThemeOptions {
  /** Preset app slug on bolmso.app (e.g. "table", "bets", "brewer", "mise", "blog", "gas", "quiz") */
  app?: string;
  /** Custom app display name for new sub-sites */
  name?: string;
  /** Custom subtitle shown on the login card */
  tagline?: string;
  /** Primary button / highlight hex color (e.g. "#148a4c") */
  accent?: string;
  /** Page background hex color */
  bg?: string;
  /** Card surface hex color */
  card?: string;
  /** Border hex color */
  border?: string;
  /** Primary text hex color */
  text?: string;
  /** Muted text hex color */
  muted?: string;
}

export interface BuildLoginUrlOptions extends BolmsoThemeOptions {
  mode?: "signin" | "signup" | "forgot";
  nextUrl?: string;
  hubOrigin?: string;
}

export interface BuildHubUrlOptions extends BolmsoThemeOptions {
  nextUrl?: string;
  hubOrigin?: string;
}

export function resolveHubOrigin(explicitOrigin?: string): string {
  if (explicitOrigin) return explicitOrigin.replace(/\/$/, "");
  if (
    typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_BOLMSO_HUB_URL
  ) {
    return process.env.NEXT_PUBLIC_BOLMSO_HUB_URL.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    if (host === BOLMSO_ROOT_DOMAIN || host === `www.${BOLMSO_ROOT_DOMAIN}`) {
      return window.location.origin;
    }
  }
  return `https://www.${BOLMSO_ROOT_DOMAIN}`;
}

function appendThemeParams(url: URL, options: BolmsoThemeOptions) {
  const themeKeys: (keyof BolmsoThemeOptions)[] = [
    "app",
    "name",
    "tagline",
    "accent",
    "bg",
    "card",
    "border",
    "text",
    "muted",
  ];
  for (const key of themeKeys) {
    const val = options[key];
    if (val) url.searchParams.set(key, val);
  }
}

export function buildBolmsoLoginUrl(options: BuildLoginUrlOptions = {}): string {
  const base = resolveHubOrigin(options.hubOrigin);
  const url = new URL("/login", base);

  if (options.mode && options.mode !== "signin") {
    url.searchParams.set("mode", options.mode);
  }

  const nextTarget =
    options.nextUrl ??
    (typeof window !== "undefined" ? window.location.href : undefined);
  if (nextTarget) {
    url.searchParams.set("next", nextTarget);
  }

  appendThemeParams(url, options);
  return url.toString();
}

export function buildBolmsoAccountUrl(options: BuildHubUrlOptions = {}): string {
  const base = resolveHubOrigin(options.hubOrigin);
  const url = new URL("/account", base);
  const nextTarget =
    options.nextUrl ??
    (typeof window !== "undefined" ? window.location.href : undefined);
  if (nextTarget) {
    url.searchParams.set("next", nextTarget);
  }
  appendThemeParams(url, options);
  return url.toString();
}

export function buildBolmsoResetPasswordUrl(options: BuildHubUrlOptions = {}): string {
  const base = resolveHubOrigin(options.hubOrigin);
  const url = new URL("/reset-password", base);
  const nextTarget =
    options.nextUrl ??
    (typeof window !== "undefined" ? window.location.href : undefined);
  if (nextTarget) {
    url.searchParams.set("next", nextTarget);
  }
  appendThemeParams(url, options);
  return url.toString();
}

export function buildBolmsoLogoutUrl(
  nextUrl?: string,
  hubOrigin?: string,
): string {
  const base = resolveHubOrigin(hubOrigin);
  const url = new URL("/logout", base);
  const target =
    nextUrl ??
    (typeof window !== "undefined" ? window.location.href : undefined);
  if (target) url.searchParams.set("next", target);
  return url.toString();
}
