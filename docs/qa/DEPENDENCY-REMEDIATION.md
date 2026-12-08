# VEYDARA dependency remediation

Scope: dependency graph and package compatibility, not exploit validation. No production wallet signatures or fund movements were used.

## Baseline

Pinned pnpm 10.34.6, base GitHub `178f89f`, npm advisory registry.

| Graph | Critical | High | Moderate | Low |
|---|---:|---:|---:|---:|
| Production | 1 | 10 | 4 | 0 |
| Full workspace | 3 | 10 | 8 | 1 |

Representative advisories: [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [WebSocket](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), [bigint-buffer](https://github.com/advisories/GHSA-3gc7-fjrx-p6mg), [TOML](https://github.com/advisories/GHSA-4qx8-w7c3-pj3p), and [Tinypool](https://github.com/advisories/GHSA-85c8-ppgw-ccpr).

Baseline sources: `cross-spawn`, `ws`, `bigint-buffer`, `toml`, `stream-json`, `uuid`, `esbuild`, `vitest`/`@vitest/mocker`, `tinypool`, and `minimatch`. Numbers count distinct advisory records, not exploitable application routes.

## Changes

- Upgrade patched `cross-spawn`, WebSocket v8 and `minimatch` inside their existing major versions.
- Use Jayson 5.1.0 on the Solana Web3 path. Its published browser JSON-RPC client path is unchanged, and its dependency list has removed the affected `stream-json` and old `uuid`. This is a targeted compatibility override, not a wallet-adapter replacement.
- Anchor's Node workspace reader consumes `toml.parse`; resolve its TOML dependency to 5.0.1. The product does not enable Anchor's CLI workspace reader.
- Replace the unpatched native `bigint-buffer` on the Solana buffer-layout adapter path with a small, private, native-free unsigned integer codec. It preserves the four endian conversion methods exercised by that adapter and rejects unsigned overflow rather than silently truncating. The Solana wallet and Kamino SDK packages are unchanged.
- Upgrade Vitest to 4.1.12, which replaces the affected runner path (Tinypool) and updates the mocker. Move the Drizzle CLI loader's esbuild to a patched version.
- Require CI's production and full dependency audits to pass. No advisory IDs or packages are ignored.

## Verification

- Frozen install succeeded with pnpm 10.34.6; no manual edits to the generated lockfile.
- Fresh npm advisory registry audits returned zero in every severity: 609 dependencies in the production graph, 849 in the full graph.
- Lint and all 173 unit/integration tests passed (21 files), including fixed-width endian vectors, overflow rejection, a legacy Web3 JSON-RPC request with mocked transport, and import of the Kamino SDK.
- `drizzle-kit check` passed. This is a migration consistency check, not a database write.
- Registry status is time-bound, not a security guarantee. Real-device wallet pairing/signing and a Vercel deployment are not established by these package tests. The integrated release must clear its own build, browser and deployment gates.
