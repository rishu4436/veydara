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
