# Authentication and request-boundary verification

Baseline: `178f89f` (GitHub main). No real user accounts, production writes, seed phrases or transactions were used in this follow-up.

## Changes

- A bounded, UTF-8-only JSON reader applies to 12 existing route files that accept JSON. Bounds apply to encoded bytes while reading, not merely the advertised content length. JSON media types are required. Malformed JSON returns 400, unsupported media type 415, and body budget exceeded 413, with generic, non-cacheable error bodies. Existing per-field schemas and authentication still run. Budgets are 4–64 KiB except for Guardian's 100-item alert batch (512 KiB); the alert acknowledgement stays at 4 KiB.
- `/api/auth/session` now explicitly varies on the session cookie and retains its existing no-store response. Private Proof Center responses continue to vary by cookie and remain no-store.
- Production-mode Next.js responses now include a candidate `Content-Security-Policy-Report-Only` header (see [W3C CSP report-only semantics](https://www.w3.org/TR/CSP3/#cspro-header)). **It does not enforce restrictions or establish protection against XSS.** Inline script/style remain allowed in the candidate for hydration and current CSS, and HTTPS/WSS connections remain permitted for existing wallet/provider flows. No remote violation reporting or telemetry collector is configured. Existing Vercel/Next security headers remain in place. Before moving to an enforced nonce policy, validate hydration, browser wallets, account signing and RPC connections on the intended hosted origins; verify the final header on Vercel.
- Added an authenticated HTTP fixture regression with fresh ephemeral EOAs and independent cookie jars. The test validates separate successful sign-ins, local cookie flags, each account's saved policies, alert inbox and intent proofs, no-store + Cookie variance for session/proof, public curated fork evidence and sign-out without affecting the other session. It does not send any transaction or try to reproduce prior vulnerabilities.

## Verification scope

- Targeted Vitest: 24 passed; body size/media type/UTF-8 cases, existing SIWE verifier controls, and Postgres/PGlite + JSON store ownership fixtures.
- Targeted ESLint, both TypeScript projects, and the Next.js production build completed successfully. Playwright HTTP tests: **2 passed** (two-account isolation and report-only CSP), using the production build on loopback with fixture data and no browser binary. The initial launcher attempt failed because the managed environment disallows interface enumeration; the test server now binds explicitly to loopback, then both tests passed.
- Baseline production HTTPS HEAD returned 200 with HSTS, DENY framing, nosniff, referrer and permissions policies but no Content-Security-Policy header. That does not verify this candidate has been deployed.
- Production-mode fixture HTTP checks have no dependency on live chart markets or funded wallets. Local HTTP tests cannot attest the hosted HTTPS-only `__Host-`/Secure attribute; the auth helper's attributes remain unchanged. Browser-wallet extension compatibility and real production two-account testing are outside this fixture claim.
- Requests rejected upstream by Vercel, authenticating through third-party wallet providers and browser console CSP diagnostics must be treated separately from these app-layer fixture checks.

## Production HTTPS smoke
Two newly generated, unfunded identities independently signed in on hardening revision 86d2e92. Both received the expected secure __Host- cookies, session HttpOnly, readable CSRF cookie, SameSite Strict, path /, and no Domain attribute. Each saw only its own dedicated monitor policy and empty private proof history; clearing policies and logout succeeded. The Android follow-up changes wallet discovery rendering only, not the verified server authentication code. No existing user's account was used. These tests do not replace the isolated negative/auth matrix or confirm historical incident access.
