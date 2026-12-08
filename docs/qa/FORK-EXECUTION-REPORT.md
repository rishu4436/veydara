# VEYDARA local fork execution verification

Tested application: baseline `178f89ff19e80de0593a2cd5d7e3147917ad73fd`, tree `79678c6d044813c19af091f7cc2ef35a5699acad`. Node 24.22.3; pinned pnpm 10.34.6.

## Toolchain validation and correction

Stock Foundry Anvil 1.7.1 reported local chain 31337 at the pinned block, but the positive test suite did not progress past funding (**0 passed / 3 failed / 2 not selected**). Its browser run hit EVM `OpcodeNotFound` reading the native NVDAc token. Generic Optimism mode did not fix it (**0 passed / 3 failed / 2 not selected**). This is consistent with the [official Base toolchain documentation](https://github.com/base/base-anvil/blob/base-anvil-fork/docs/base.md): B20 requires dispatch to Base-native precompiles, which stock Foundry does not provide.

Installed the [official Base Anvil v1.5.1 release](https://github.com/base/base-anvil/releases/tag/v1.5.1); the downloaded Linux amd64 archive matched the release SHA-256. The executable identifies itself as Anvil 1.6.0-v1.5.1, commit `571865d16650580623d69a1eba4840badbaa1843`. With Base precompiles enabled (`--base`), `pnpm fork` started on loopback. Independently observed `eth_chainId=0x7a69` and tested from pinned Base block **60315121** via the public archive RPC. Used only disposable local accounts and permissions restricted to the current user. No secrets were committed or printed. No mainnet transaction, external approval or real funds were used.

For repeatability, use the Base-distributed `base-anvil` executable, not stock Anvil. Set `ANVIL_BIN` to its absolute executable path (the official wrapper enables Base mode). If using the raw pinned release binary, wrap it with `--base` as above. Confirm the RPC is loopback and chain ID 31337 before using it.

## Positive CLI lifecycle: 3/3 passed

Ran the three positive cases with `pnpm record:fork -t` (2 additional drills deliberately not selected). All seven lifecycle transactions had successful **local-fork** receipts; the app reconciled each action against the Spoke. Decimal health factors below are produced by the same exact bigint result as the forked protocol; all predictions were within the existing 0.1% interest-drift bound.

| Procedure | Fork blocks | Local receipts | Exact Spoke and model HF (WAD) |
|---|---|---|---|
| Approve, supply 1 NVDAc, enable collateral and borrow 30 USDC | 60315123–60315126 | 4 success | 3029705063151744777 |
| Approve and partially repay 10 USDC | 60315127–60315128 | 2 success | 4544557366519343275 |
| Withdraw 0.2 NVDAc | 60315129 | 1 success | 3635645893215474620 |

The ephemeral fork is not a mainnet network and its receipts must never be represented as such. Existing historical fixtures remain unchanged. No bypass, deliberate forced-send/revert drill or production signing was tested. Browser verification, when present, uses a mock injected wallet and is not evidence of real extension support.

## Browser fixture and issue register

On the verified baseline, the Base-compatible Chromium/mock-wallet run connected, completed valid SIWE, added/switched to local chain 31337, and funded 1 NVDAc. The positive test failed (0/1) before the first signing request: Prepare was enabled before symbol metadata loaded, and it reported `unknown reserve NVDAc`. The trace showed no prepare API request and no wallet signing for this attempt. The old browser selector depended on a separate live Base snapshot, not on the local fork used for signing. This was a fork-only P1 workflow blocker.

The correction gets symbol, reserve ID and decimals from the already-guarded local fork status, pinned to the same local block as its displayed balances. The browser disables Prepare and states why if current fork metadata is unavailable or does not contain a selected asset. The server still revalidates the transaction preview against genuinely fresh, internally block-consistent local state before any signing. Hosted execution remains disabled. The isolated browser fixture has a missing-data regression, and the positive local-wallet test deliberately keeps the unrelated live market endpoint unavailable.
