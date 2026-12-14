# Touchline integration contract

This document describes the implemented source interface and the checks still required before live use.

## Public network
| Network | Chain ID | RPC |
|---|---|---|
| Gno mainnet | `gnoland-1` | `https://rpc.gno.land:443` |

The public frontend and deployment helper target mainnet only. Local gnodev is used for automated development tests; it is not a launch environment.

## Realm path
The source currently uses the placeholder `gno.land/r/demo/fantasy`. Replace this with the intended deployer's address namespace before deployment and update `web/config.js` to match exactly. The package deployer becomes permanent admin during `init(cur realm)`.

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

The frontend reads the module result from `result.response.ResponseBase.Data` and checks `result.response.ResponseBase.Error` because ABCI application errors may be returned inside an HTTP 200 response. The qeval JSON payload is an object with a `results` array of TypedValue objects. The local devnet smoke test verifies `ResponseBase.Data`, `ResponseBase.Error`, base64 decoding, `results[0].V.value` and the manager-address expression. Mainnet query behavior against the deployed realm remains a release gate.

## Acceptance criteria
- [x] Adena connect/account display and request shapes checked against official documentation.
- [x] Client-side squad validation; realm remains authoritative.
- [x] 11 integer arguments for signed SubmitSquad call.
- [x] Mock RPC read path for catalogue, manager squad, matchweek status and standings.
- [x] Official Gno v1.8.1 format check, lint and all 32 realm tests pass in GitHub Actions.
- [x] Local RPC envelope and qeval argument verification.
- [x] Mainnet RPC status, chain ID and CORS preflight check.
- [ ] Live Adena extension verification.
- [ ] Mainnet package deployment and deployed-realm query verification.
- [x] Local gnodev transaction lifecycle (deploy, seed, set publisher, submit, lock, stats, finalize, leaderboard; negative duplicate/freeze/missing-stats cases).
- [ ] Mainnet manager/operator transaction lifecycle.
- [ ] Transaction explorer links and demo video.

## Boundary
Mock wallet/RPC tests and local devnet transactions do not prove live chain compatibility or mainnet deployment.
