# VEYDARA pre-submission QA

Baseline: `75480c5130cc4f25e21ebcd50b2b2f1107c2432d` on GitHub and Vercel. The release candidate is the Git revision containing this report. See [production verification](PRODUCTION-VERIFICATION.md), [bug register](BUG-REGISTER.md), [security review](SECURITY-REVIEW.md), and [submission readiness](SUBMISSION-READINESS.md).

## Financial and data checks

- Six specified stress points tested against independent expected values: 1.82, 1.365, 0.91, 0, 1.00 and 2.73. At 10 units and 70% factor with $500 debt, the modeled threshold is $71.42857142857143. Focused suite includes invalid/blank/zero inputs, near-boundary direction and 300 seeded monotonicity trials. This is single collateral with fixed USD-equivalent debt, not Aave liquidation execution.
- Independently recalculated EMA20/50, RSI14, ATR14 and MACD (12/26/9) against 528 production closed candles: 199/199/113/17 for 1h/4h/1d/1w. Maximum numeric difference was 2e-13 at 1e-9 tolerance; no null mismatches; weekly correctly lacks EMA20/50 and MACD with 17 samples. Baseline raw series was ordered, unique, and coherent. Does not establish independent market price accuracy.
- At Base block 67654516, all nine independent reserve, raw oracle, decimals, factor, fee, borrow-rate and liquidity checks agreed with the production market response. Collateral factor 7,000 bps; oracle 13400604839 at 8 decimals; USDC borrow APR about 3.339%. `pnpm test:live` passed all 5 tests, including exact Aave health factors for five sampled positions (zero relative error). No state-changing chain operations.
- 14 issues tracked and addressed in the candidate. All production security findings were source review/defensive validation; no private production rows accessed, no vulnerability reproduction or intrusive checks.

## Execution and limitations

- Local tooling: Node 24.22.3 (repository permits >=22), pinned pnpm 10.34.6. Frozen install succeeded; `check:env` ran with no local credentials. Deployment configuration checked by metadata only.
- `pnpm probe:cmc` exited because the local key was not set. Used live authenticated production ledger evidence and distinguished the recorded plan probe from current service behavior.
- `pnpm verify:registry` hit keyless rate limiting; do not treat the registry-wide run as verified. See production verification for the checked assets.
- Read-only page census and production live endpoint evidence are not authenticated wallet/browser coverage. Full two-account authenticated browser/security matrix, real injected wallet extensions, Firefox/WebKit, real Android, local Anvil lifecycle signing, exhaustive holidays and field INP were not verified in this sprint.
- The first Lighthouse run crashed; a retry succeeded on the baseline overview: performance 86, accessibility 96, LCP 0.96 s, CLS 0.00, TBT 341 ms. TBT is not INP. Earlier HTTP TTFB 2.11–6.03 s was one census, not real-user performance.

- Integrated candidate lint and type check passed. Local unit/integration: **165 passed, 0 failed, 0 skipped** across 19 files. Separate live RPC/keyless checks: **5 passed, 0 failed, 0 skipped**. Browser and deploy gates are tracked separately; these counts do not include browser retries or unexecuted cases.

- First corrected production revision `f966f09` was Ready and confirmed guest research history was empty; the revised signed-out Playwright judge journey passed. The 320 px Kamino finding triggered a follow-up release. Full output and exact final revision are in the final release receipt.
