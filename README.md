# @bolmso/auth

Shared SSO helpers, cookie utilities, React auth components, and Next.js Supabase wrappers for `*.bolmso.app`.

## Entrypoints

- `@bolmso/auth` — Cookie options, host-only cookie cleanup, raw `Cookie` header duplicate probing, and `bolmso.app` login/logout URL builders.
- `@bolmso/auth/client` — `"use client"` hooks and components (`createBolmsoBrowserClient`, `getBolmsoSupabaseClient`, `useBolmsoAuth`, `BolmsoAuthButton`, `BolmsoLoginRedirect`).
- `@bolmso/auth/server` — Server-side Supabase clients (`createBolmsoServerClient`, `createBolmsoAdminClient`, `createBolmsoPublicClient`) and `handleBolmsoAuthCallback`.
- `@bolmso/auth/next` — Next.js proxy/middleware session refresher (`updateBolmsoSession`, `redirectPreservingCookies`).
