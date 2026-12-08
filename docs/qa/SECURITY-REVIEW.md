# VEYDARA defensive security review

**Baseline:** `75480c5130cc4f25e21ebcd50b2b2f1107c2432d` · **Reviewed:** 2026-12-08 UTC
**Scope:** source review, dependency audit, normal anonymous production response headers, and isolated fixture/adapter checks. No active vulnerability reproduction, production user records, principal swaps on production, or real wallet transactions. This is not an independent penetration test or assurance certification.

## Findings and corrections

| ID | Severity | Finding | Correction / validation |
| --- | --- | --- | --- |
| SEC-01 | P0 | Static source review showed the public Proof Center route read the global private-intent and local-fork history, including full records. | Both Postgres and local JSON now require an owner and kind to list stored proofs. Ownership comes from the SIWE session. Curated, committed fork demo evidence remains public; unowned historical rows are never returned, and new guest intent solves are not persisted. Browser proof queries use session identity and verify the server's viewer before displaying. Two-owner fixture coverage exercises both adapters. |
| SEC-02 | P1 | Guardian used a shared browser-wide cache and attached server state based on an authenticated boolean rather than account identity. | Use new, distinct guest/account storage namespaces without migrating old ambiguous state, compare the requested viewer to the session for Guardian sync, and discard late responses after identity changes. No server account inherits another account's policy automatically. Browser account-switch validation remains subject to the final E2E ledger. |
| SEC-03 | P1 | Several RPC failures and log paths could include provider diagnostics or unexpected driver error details. | Stable public Base and Solana failure messages; unexpected HTTP and CMC ledger errors log a generic message instead of the original object. Controlled provider-failure fixtures check these paths without authenticating to a real service. Full upstream data and third-party log redaction vary by provider; no blanket leak-free assertion. |
| SEC-04 | P1 | Intent solve is read-only on chain but also persisted signed-in history; the original write path used weaker origin protection than the authenticated write routes. | Strict same-origin validation and session CSRF validation before signed-in execution/recording; guest read-only analysis remains possible without history writes. |

No destructive database remediation was performed. If access logs suggest historical private proof access, treat that as a separate incident assessment; this patch only stops future application-level exposure. A browser's local storage is not a secure vault. Separate browser profiles are still appropriate when sharing a device.

## Design controls inspected

- SIWE uses server-created short-lived single-use nonces, verifies origin/domain and accepted chain, validates event time, and verifies possession of the address by signature. The database consumes nonces conditionally. Session tokens are stored hashed with expiration; successful sign-in rotates the current session. The HTTPS session cookie is designed as `__Host-`, Secure, HttpOnly, SameSite=Strict and Path=/; the separate CSRF cookie is readable by application JS and its hash is checked against the session for authorized writes. Live signed-in response cookies were not inspected.
- Wallet, policy and alert database operations reviewed use the authenticated session's user ID and Drizzle structured predicates. Loaded proofs are scoped after this patch; public wallet holdings endpoints remain intentionally read-only on public chain addresses and are not an authentication mechanism.
- Production anonymous homepage headers before changes: HTTP 200, Strict-Transport-Security `max-age=63072000; includeSubDomains; preload`, X-Frame-Options `DENY`, X-Content-Type-Options `nosniff`, Referrer-Policy `strict-origin-when-cross-origin`, Permissions-Policy disabled camera, microphone and geolocation. No CSP header observed. A nonce CSP requires wallet and hydration compatibility verification before enforcement.
- Server environment schema does not use `NEXT_PUBLIC_` for keys. No credential values were read or printed for this review. Full built-bundle, history, Vercel log, runtime secret, and deployment scanning are not covered by the scoped security check; do not treat absence of evidence as evidence of absence.
- Configured RPC endpoints are server-controlled, while inspected public asset inputs use address/chain schemas. No broad SSRF, XSS or SQLi assurance is implied by source inspection. Rate limits are in-process; they do not establish a shared distributed abuse budget on serverless. Public CMC use and method routes should be assessed alongside Vercel firewall controls.
- No direct signing or broadcasting tested here. Production Fork Lab is statically gated when Vercel is set; this isn't proof of the full fork execution lifecycle.

## Dependency audit

`pnpm 10.34.6 audit --prod --json` executed against the committed lockfile using the npm advisory registry: **15 advisories: 1 critical, 10 high, 4 moderate**. No broad major upgrades applied. The critical [cross-spawn advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) concerns Windows child-process spawning (dependency path through the Solana wallet adapter's React Native debugger CLI); no browser or Linux Vercel request path using that CLI was established. The high [ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) is on the transitive Solana mobile wallet/RPC subscription path. Additional advisories appear in bigint-buffer (1), toml (6), cross-spawn (2 further), stream-json (3), and uuid (1). Applicability of those paths to every hosted route remains unverified. Record them as open, prioritize wallet/RPC dependencies, and stage compatible patches rather than calling the dependency gate clean.

## Remaining verification

- Two production test accounts and browser wallet sessions were not created; direct API isolation with authenticated test accounts, revoked/expired cookies in a browser, multiple simultaneous sessions, production log inspection, and a full wallet sign-off require the broader QA ledger.
- Verify the production SIWE origin configuration and cookies using dedicated wallets without transmitting or storing seed phrases in the audit. Confirm security/privacy smoke tests against the intended release, not merely a preview.
