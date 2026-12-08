# VEYDARA QA bug register

Baseline: `75480c5130cc4f25e21ebcd50b2b2f1107c2432d`. A fix in the release candidate is not proof of production deployment. Sensitive security findings were reviewed defensively, without accessing private production records.

| ID | Priority | Scope and expected/observed behavior | Fix and verification |
|---|---|---|---|
| SEC-01 | P0 | Proof Center: saved signed-in research belongs only to its owner; the old retrieval path lacked an owner scope. Found by code review, not by reading real users' records. | Scope both data stores and the view by owner; serve guests only curated public fork evidence and don't persist guest intent history. Owner-scoped adapter cases and fixture-flow check. |
| SEC-02 | P1 | Guardian: local browser cache did not distinguish viewers. | Separate guest and signed-in state, key by account and reset on viewer changes. See security review. |
| SEC-03 | P1 | Provider errors: raw RPC details were eligible for client/log output. No live disclosure was observed. | Return generic actionable errors without upstream diagnostics. Defensive regression. |
| SEC-04 | P1 | Signed-in intent history writes did not require the same CSRF check as other account writes. | Require the existing CSRF guard for saved signed-in intents. See security review. |
| RISK-01 | P0 | Market Lens: extreme finite positive inputs could yield an infinite boundary; very near 1.00, direction could be classified as exactly on the boundary. | Require finite outputs and retain real above/below direction. Focused deterministic/year-independent edge regressions. |
| RISK-02 | P1 | Market Lens: price-drop slider capped at 95%; blank/zero debt states were unclear and failed refreshes could leave prior results visible. | Permit 100%, show no exposure for valid zero debt, remove invalid or failed-refresh results, and distinguish oracle freshness from pinned data. Vitest and fixture browser regression. |
| DATA-01 | P1 | DEX candle transformation accepted duplicated timestamps and inconsistent OHLC data and could miscount missing intervals. | Canonicalize timestamps; reject inconsistent OHLC, do not invent volume, count true missing intervals, and keep forming candles out of indicators. Unit regressions. |
| DATA-02 | P1 | CMC gateway: body read could outlive request timeout; quota and transient errors could provoke unnecessary calls. | Bound response-body time, handle quotas across endpoints on one mode, increase transient backoff, count invalid bodies as failures, and sanitize errors. Controlled gateway tests, not production load. |
| DATA-03 | P1 | The recorded NVDAc DEX plan probe used the oracle feed address rather than the token contract. | Use canonical exact contract and mark historical row as an oracle-address query. The live user-facing NVDAc DEX integration already used the correct Base contract. |
| DATA-04 | P2 | RSI for flat prices showed overbought. | Report neutral RSI 50; retain usual behavior for one-directional series. Unit regression. |
| INT-01 | P1 | A request with an unsupported instruction still returned a partial plan, and repeated conflicting amounts or limits could silently override one another. | Block until clarified, preserve the parse trace, and accept recognized normal borrow/maximum language. Unit and browser regression. |
| NAV-01 | P1 | Capital Constellation linked ETH/SOL native holdings to contract-only URLs that result in HTTP 400 from asset data. | Keep native nodes, explicitly label them and omit the invalid link; key nodes by chain and address. Contract holdings retain links. |
| UI-01 | P1 | At 320 px the signed-out homepage extended 44 px past the viewport; at 360 px it extended 4 px. | Make the overview grid and cards shrink within the viewport. The read-only route/browser spec checks eight widths. |

| UI-02 | P2 | On the first corrected production build (`f966f09`), Kamino at 320 px extended 37 px beyond the viewport because its address field set a 320 px minimum before card padding. | Make the field shrink and occupy the row on mobile. Added a 320 px browser regression. |

The remaining dependency findings and excluded deeper security checks are listed in [Security review](SECURITY-REVIEW.md). See [Final QA report](FINAL-QA-REPORT.md) for the executed test results and release limits.
