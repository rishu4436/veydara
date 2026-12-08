# VEYDARA hardening sprint
Privacy-fixed baseline 178f89ff19e80de0593a2cd5d7e3147917ad73fd, dpl_2gpUiXcAJHBP3BhNYwEPP4ua4YSU.

| Item | Remediation and verification |
|---|---|
| Dependency advisories | See dependency report and blocking CI. |
| Historical Proof Center exposure (prior P0) | Shipped ownership fix retained. Metadata-only assessment cannot determine historical access. |
| Auth and input limits | Request byte bounds, cookie variance, two independent fixture sessions. |
| CSP | Report-only candidate; enforcement remains pending. |
| Distributed budgets | Additive Postgres migration and atomic shared counter verified in PGlite. Client IP is only accepted from Vercel-managed infrastructure, kept out of storage and mapped by keyed hash to bounded route slots. Colliding clients share a slot. Not enabled until migration and server-only VEYDARA_RATE_LIMIT_KEY are configured. |
| Base read reliability | Bounded retry for identified pinned-block lag; no block mixing or changes to wallet signing. |
| CMC data | Twelve supported contracts/mints independently checked through authenticated production responses; all 10 Base decimals matched, and both Solana mint decimals independently verified via read-only RPC. Seven runtime endpoints observed, separate from plan probes. |
| Fork and physical wallets | Separate reports; do not infer actual wallet-extension or mainnet execution from fixtures. |
| Credential and performance | Separate redacted scan, cross-browser and lab reports. |

## Consolidated open and corrected items

| Finding | Severity | Root cause / outcome | Evidence |
|---|---|---|---|
| Production dependencies | Critical / high / moderate | Updated compatible dependencies, replaced the vulnerable native codec with a bounded native-free implementation, and made both audits blocking. | Zero findings in production and complete graphs, frozen lockfile and compatibility regressions. |
| Historical private proof visibility | Prior P0 | Owner filter missing on former path; already deployed correction retained. Historical access is still undetermined because retained logs do not cover the exposure window. | Incident report and current anonymous/authorized isolation checks. |
| Shared request quota | P1 operational protection | Local in-process quotas cannot coordinate; tested atomic Postgres budgets on the additive migration. | Scoped PGlite integration; production config and DB migration deliberately not applied. |
| Base RPC block lag | P2 availability | A newly pinned height was temporarily unavailable; retry recognized read-only lag without changing height. | Mock transport plus 5/5 live tests on the hardening candidate. |
| Fork setup and reserve selector | P1 fork-only | Stock Anvil lacked Base native token precompiles, and the browser used live-market metadata for local reserve selection. | 3/3 local CLI and 1/1 positive wallet-browser flow on official Base Anvil, plus missing-metadata fixture. |
| Android wallet list rendering | P1 mobile | SSR and first browser render disagreed when Android discovered an adapter before React attached. | Wallet discovery now displays after mount; fixture checks Overview and Account. |
| CSP and body bounds | P1/P2 defense | Bounded JSON parsing, no-cache cookie variance and report-only CSP landed. | Fixture checks and production response headers; policy enforcement not claimed. |
| Unavailable compatibility environments | Pending | Firefox/WebKit launch and real extension/hardware coverage remain unresolved. | Browser and wallet reports. |

The previous issue register remains available on qa/verified-release. No credential rotation was initiated; no credential exposure was established.

**Disposition:** GO for the signed-out and read-only hackathon demo. Do not treat this as an unrestricted security or trading release. Distributed budget activation, CSP enforcement, full historical incident evidence, real wallet extensions, physical-device checks and unavailable browser engines remain open. The final deployment and genuinely exercised test cases are distinguished in the release receipt. Nothing was submitted or posted.
