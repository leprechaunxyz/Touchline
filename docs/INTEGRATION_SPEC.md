# Touchline integration contract

This document describes the implemented source interface and the checks still required before live use.

## Networks
| Environment | Chain ID | RPC |
|---|---|---|
| Mainnet | `gnoland-1` | `https://rpc.gno.land:443` |
| Onyx testnet | `onyx-1` | `https://rpc.onyx.testnets.gno.land:443` |

## Realm path
The source currently uses `gno.land/r/demo/fantasy`. Replace this with the deployer's address namespace before deployment and update `web/config.js` to match exactly.

## Transactions
| Function | Caller | User arguments |
|---|---|---|
| `AddPlayer` | admin | id, name, club, position, price units |
| `SetResultsPublisher` | admin | valid bech32 publisher address |
| `SubmitSquad` | manager | 11 integer player IDs |
| `LockMatchweek` | admin | none |
| `SetPlayerStats` | publisher/admin | player ID, MatchStats |
| `SetPlayerStatsRaw` | publisher/admin | player ID and eight scalar stats fields |
| `FinalizeMatchweek` | publisher/admin | none |

MatchStats fields: Minutes (0–130), Goals (0–10), Assists (0–10), CleanSheets (0–1, requires 60+ minutes), Saves (0–50, goalkeeper only), YellowCards (0–2), RedCards (0–1), OwnGoals (0–3). Events require at least one minute played. Every selected player needs a record; non-appearances use all-zero stats. Corrections are unsupported.

## Read queries used by the frontend
All calls use `vm/qeval_json` and expect a JSON object with `results[0]` containing an Amino TypedValue whose string is at `V.value`. The manager address argument is cast to Gno's native `address` type, for example `GetManagerSquadSummary(address("g1..."))`.

| Expression | Return value |
|---|---|
| `PlayerCountSummary()` | decimal player count |
| `GetAdminSummary()` | deployer/admin address |
| `GetResultsPublisherSummary()` | configured publisher address, or empty string |
| `ManagerCountSummary()` | decimal submitted-squad count |
| `GetPlayerStatsStatusSummary(id)` | `SET` or `PENDING` |
| `GetMatchweekStatus()` | `OPEN`, `LOCKED`, or `FINALIZED` |
| `PlayerIDAt(index)` | decimal player ID as a string, in catalogue insertion order |
| `GetPlayerCatalogueSummary()` | semicolon-separated player rows; each row is `id|name|club|position|priceUnits|points` |
| `GetPlayerSummary(id)` | `id|name|club|position|priceUnits|points` |
| `GetManagerSquadSummary(address("g1..."))` | comma-separated IDs, then `|`, then score; `NONE` if absent |
| `GetLeaderboardSummary()` | semicolon-separated `rank|manager|score` rows; finalization required |

The underlying realm also exposes typed queries: `PlayerCount()`, `GetPlayer(id)`, `ManagerCount()`, `ManagerAt(index)`, `GetSquad(manager)`, `GetStanding(rank)`, `GetStandingSummary(rank)`, `IsMatchweekLocked()`, and `IsMatchweekFinalized()`.

The frontend reads the module result from `result.response.ResponseBase.Data` and checks `result.response.ResponseBase.Error` because ABCI application errors may be returned inside an HTTP 200 response. The qeval JSON payload is an object with a `results` array of TypedValue objects. The local devnet smoke test verifies `ResponseBase.Data`, `ResponseBase.Error`, base64 decoding, `results[0].V.value` and the manager-address expression. Public RPC/CORS and target-network behavior still need verification.

## Acceptance criteria
- [x] Adena connect/account display (mock-provider tested).
- [x] Client-side squad validation; realm remains authoritative.
- [x] 11 integer arguments for signed SubmitSquad call (mock-provider tested).
- [x] Mock RPC read path for catalogue, manager squad, matchweek status and standings.
- [x] Official Gno v1.8.1 format check, lint and all 32 realm tests pass in GitHub Actions.
- [ ] Live Adena extension verification.
- [x] Local RPC envelope and qeval argument verification.
- [x] Public mainnet/Onyx RPC status, chain IDs and CORS preflight.
- [ ] Public-network qeval_json and deployed-realm query verification.
- [x] Local gnodev transaction lifecycle (deploy, seed, set publisher, submit, lock, stats, finalize, leaderboard; negative duplicate/freeze/missing-stats cases).
- [ ] Onyx testnet lifecycle and authorization rehearsal.
- [ ] Mainnet realm deployment and real end-to-end transaction.
- [ ] Transaction explorer links and demo video.

## Boundary
The app is a source prototype. Mock wallet/RPC tests do not prove live chain compatibility or deployment.
