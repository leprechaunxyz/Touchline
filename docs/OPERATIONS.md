# Touchline operator runbook

The local gnodev lifecycle smoke test is automated at `scripts/devnet-smoke.sh`. It covers deployment, player seeding, publisher setup, squad submission, lock, stats, finalization and expected rejection cases. Onyx/mainnet operation still requires separate network verification. It is not evidence that deployment has happened. The browser-based operator workflow lives at `web/operator.html`. See `docs/DEPLOYMENT_GUIDE.md` for the deployer namespace, Onyx faucet, addpkg and activation steps.

## 1. Confirm deployment
- Confirm intended deployer wallet and its `g1...` address.
- Replace `gno.land/r/demo/fantasy` in `realm/gnomod.toml` with `gno.land/r/<deployer-g1-address>/fantasy`.
- Keep the same exact path in frontend config and hackathon submission.
- Rehearse on Onyx (`onyx-1`), then deploy to mainnet (`gnoland-1`) only after tests pass.

## 2. Initialise and configure
1. The realm's `init(cur realm)` captures `cur.Previous().Address()` as admin during package deployment. Deploy using the intended admin wallet. The separate `web/operator.html` console can seed players, set the publisher, lock the matchweek and enter stats; the realm rejects wallets without the required role.
2. Call `AddPlayer` for each record in `web/player-pool-2026-27.json`, passing `price_units` as integer `price`.
3. Verify player count and inspect every player through `PlayerIDAt(index)` and `GetPlayer(id)` in catalogue insertion order.
4. Call `SetResultsPublisher` with a valid bech32 address belonging to the designated publisher wallet. The realm rejects malformed addresses.
5. Verify selected matchweek and prices before opening submissions.

## 3. Collect squads
- Managers submit exactly 11 unique player IDs through `SubmitSquad`.
- Realm enforces 100.0-credit budget, position counts and one submission per wallet.
- Verify using `ManagerCount()`, `ManagerAt(index)`, `GetSquad(manager)`.
- Do not lock before entry closes and at least one squad exists.

## 4. Lock and enter results
1. Admin calls `LockMatchweek`.
2. Publisher calls `SetPlayerStatsRaw` from the operator console (or `SetPlayerStats(playerID, stats)` from a compatible client) once for every player selected by any submitted squad.
3. Non-appearing players need an explicit all-zero stats record.
4. Inspect `GetPlayer(id)` before finalization.
5. Corrections are not supported in this MVP; do not silently overwrite a submitted record.

## 5. Finalize
1. Publisher/admin calls `FinalizeMatchweek`.
2. Confirm `IsMatchweekFinalized()`.
3. Read `GetLeaderboardSummary()` for final standings.
4. Capture transaction references, realm URL, stats, standings and demo footage.

## Safety
- The package deployer becomes admin permanently during `init(cur realm)`.
- Never share wallet mnemonic or private key.
- Publisher is trusted for real-world statistics; Gno validates and computes but cannot verify match events.
- Distinguish CI local-devnet transactions from browser-wallet activity. Do not advertise the browser prototype as live Adena-signed until tested with the extension and target network.
