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
export declare function resolveHubOrigin(explicitOrigin?: string): string;
export declare function buildBolmsoLoginUrl(options?: BuildLoginUrlOptions): string;
export declare function buildBolmsoAccountUrl(options?: BuildHubUrlOptions): string;
export declare function buildBolmsoResetPasswordUrl(options?: BuildHubUrlOptions): string;
export declare function buildBolmsoLogoutUrl(nextUrl?: string, hubOrigin?: string): string;
//# sourceMappingURL=urls.d.ts.map