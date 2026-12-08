# VEYDARA production verification

Production: https://veydara-app.vercel.app · Source: https://github.com/rishu4436/veydara

## Baseline, December 8, 2026, UTC

- Initial GitHub main and Vercel production were both `75480c5130cc4f25e21ebcd50b2b2f1107c2432d`, Vercel `dpl_ijtDDVyhSYJedaXy5wdwQwVLbVaG` Ready. No open PRs at baseline. [Baseline CI](https://github.com/rishu4436/veydara/actions/runs/48018440475) green; its dependency-audit step is non-blocking.
- All 12 repository-discovered page routes returned HTTP 200 signed out: overview, account, alpha, NVDAc asset, discover, fork, futures, guardian, Kamino, positions, proof, strategies. This does not imply all behavior or authenticated paths were checked.
- Vercel configuration metadata confirmed CMC API and database variables for production/preview and an explicit production public origin. No values read or copied. Production credit ledger read 50 persisted PostgreSQL rows; no production database writes or direct authentication to the database.
- Seven authenticated runtime endpoints verified from successful production statuses and application source: `/v1/key/info`, `/v3/cryptocurrency/quotes/latest`, `/v2/cryptocurrency/info`, `/v1/dex/token`, `/v1/k-line/candles`, `/v5/real-world-assets/map`, `/v5/real-world-assets/quotes/latest`.
- Recorded project-key access on Dec 8 at 06:03:28 UTC: RWA info, issuer list and details, and market pairs were accepted; **access only**, not runtime integration. RWA historical quotes, CEX OHLCV history and CMC AI returned 403/1006 on that probe. These are dated observations, not a new full authenticated re-probe.
- Public-safe example, not a current trading quote: Base NVDAc `0xb20000000000000000000078ee7ce2fe4908108c`, exact CMC ID 42461, 8 decimals at block 67653199. Exact token quote $134.09993408 at 09:09:04 UTC; aggregate tokenized reference $134.12838702 at 09:10:12 UTC; Aave oracle $134.00604839 at 09:03:56 UTC. US stock market closed. No claim of a live listed-share quote.
- Checked Base AAPLc (CMC 42427), Base and Solana USDC (CMC 3408, distinct contracts), Solana USDT (825), and an unregistered Base cbBTC (not Aave eligible in the app); rejected NVDAc submitted as a Solana mint. This was a representative sample, not a registry-wide sweep.
- Mainnet signing, hosted Fork Lab execution and automated Guardian rescue report unavailable; no real funds used.

## Release verification

Compare the production domain's deployment SHA with the intended release SHA, not merely the newest GitHub commit. Retain the baseline deployment for rollback. Use the separate read-only browser configuration (`pnpm exec playwright test -c playwright.live.config.ts`) and never enable guest Proof Center coverage against a revision before the privacy fix. Fixture suites use `pnpm e2e`; their results do not prove live upstream behavior.

First corrected release: `f966f09a08ecb84defcd66dca7b0e913f6719e35`, `dpl_AN35JMzyhdJtaGaxoyx28NY5G6HQ` Ready, [pre-merge CI](https://github.com/rishu4436/veydara/actions/runs/48027709063). Signed-out proof API: no private intents, Postgres store, no hosted curated fork records returned. Exact NVDAc CMC quote and 199 closed hourly candles still reported `cmc-pro`. Live judge journey passed after replacing an immediate URL assertion with a Playwright wait.

## Final deployed result

- Vercel production alias returned Ready on commit `178f89ff19e80de0593a2cd5d7e3147917ad73fd` / deployment `dpl_2gpUiXcAJHBP3BhNYwEPP4ua4YSU`.
- Final guest journey: Discover → exact NVDAc Passport → distinct sources → Guided/Pro → stress below threshold and change debt to cross above → Strategies entry point → public CMC Proof Center. No wallet, account, API key entry or transaction.
- Final NVDAc API response: authenticated `cmc-pro` exact quote $133.5472364603914 observed 09:25:00 UTC, real RWA aggregate and Aave status present, 199 hourly closed candles sourced from CMC Pro. Final Aave block 67657875, oracle 8 decimals, raw 13400604839, factor 7,000 bps. These are recorded observations and not a current quote.
- Signed-out proof history: zero private intents, Postgres storage advertised; zero hosted curated fork records returned. The warmed public credit ledger returned 15 rows and listed the seven authenticated runtime endpoints. The verified fork artifacts in fixture tests are not hosted fork execution.
