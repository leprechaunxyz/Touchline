# Touchline operator runbook

This runbook assumes the realm has passed local Gno tests and is deployed to the intended network. It is not evidence that deployment has happened.

## 1. Confirm deployment
- Confirm intended deployer wallet and its `g1...` address.
- Replace `gno.land/r/demo/fantasy` in `realm/gnomod.toml` with `gno.land/r/<deployer-g1-address>/fantasy`.
- Keep the same exact path in frontend config and hackathon submission.
- Rehearse on Onyx (`onyx-1`), then deploy to mainnet (`gnoland-1`) only after tests pass.

## 2. Initialise and configure
1. **Critical:** the current realm gives permanent admin to the first direct wallet caller of `Initialize`. Do not leave the deployed realm uninitialized or publicly announce it before the intended admin initializes it. Prefer atomic deployment/initialization if supported; this first-caller design remains a release blocker until its deployment safety is proven.
2. Call `AddPlayer` for each record in `web/player-pool-2026-27.json`, passing `price_units` as integer `price`.
3. Verify player count and inspect `GetPlayer(id)`.
4. Call `SetResultsPublisher` with the publisher wallet address.
5. Verify selected matchweek and prices before opening submissions.

## 3. Collect squads
- Managers submit exactly 11 unique player IDs through `SubmitSquad`.
- Realm enforces 100.0-credit budget, position counts and one submission per wallet.
- Verify using `ManagerCount()`, `ManagerAt(index)`, `GetSquad(manager)`.
- Do not lock before entry closes and at least one squad exists.

## 4. Lock and enter results
1. Admin calls `LockMatchweek`.
2. Publisher calls `SetPlayerStats(playerID, stats)` once for every player selected by any submitted squad.
3. Non-appearing players need an explicit all-zero stats record.
4. Inspect `GetPlayer(id)` before finalization.
5. Corrections are not supported in this MVP; do not silently overwrite a submitted record.

## 5. Finalize
1. Publisher/admin calls `FinalizeMatchweek`.
2. Confirm `IsMatchweekFinalized()`.
3. Read `GetLeaderboardSummary()` for final standings.
4. Capture transaction references, realm URL, stats, standings and demo footage.

## Safety
- First caller of `Initialize` becomes admin permanently.
- Never share wallet mnemonic or private key.
- Publisher is trusted for real-world statistics; Gno validates and computes but cannot verify match events.
- Do not advertise local prototype interactions as signed transactions.
