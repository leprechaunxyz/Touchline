# Touchline integration contract

This document describes the intended frontend/realm interface and records prototype gaps.

## Networks
| Environment | Chain ID | RPC |
|---|---|---|
| Mainnet | `gnoland-1` | `https://rpc.gno.land:443` |
| Onyx testnet | `onyx-1` | `https://rpc.onyx.testnets.gno.land:443` |

## Realm path
Current local module path: `gno.land/r/demo/fantasy`. Replace with deployer's address namespace before deployment and update frontend config.

## Transactions
| Function | Caller | User arguments |
|---|---|---|
| `Initialize` | intended admin | none |
| `AddPlayer` | admin | id, name, club, position, price units |
| `SetResultsPublisher` | admin | publisher address |
| `SubmitSquad` | manager | 11 integer player IDs |
| `LockMatchweek` | admin | none |
| `SetPlayerStats` | publisher/admin | player ID, MatchStats |
| `FinalizeMatchweek` | publisher/admin | none |

MatchStats fields: Minutes (0–130), Goals (0–10), Assists (0–10), CleanSheets (0–1, requires 60+ minutes), Saves (0–50, goalkeeper only), YellowCards (0–2), RedCards (0–1), OwnGoals (0–3). Events require at least one minute played. Every selected player needs a record; non-appearances use all-zero stats. Corrections are unsupported.

## Read queries currently implemented in realm
- `PlayerCount()`, `GetPlayer(id)`
- `ManagerCount()`, `ManagerAt(index)`, `GetSquad(manager)`
- `GetStanding(rank)`, `GetStandingSummary(rank)`, `GetLeaderboardSummary()`
- `IsMatchweekLocked()`, `IsMatchweekFinalized()`

Frontend integration expects primitive-string wrappers for qeval JSON. These wrappers must be verified against the final deployed realm before disabling demo mode.

## Acceptance criteria
- [x] Adena connect/account display (mock-provider tested).
- [x] Client-side squad validation; realm remains authoritative.
- [x] 11 integer arguments for signed SubmitSquad call (mock-provider tested).
- [x] Mock RPC read path for catalogue, manager squad, matchweek status and standings.
- [ ] Live Adena extension verification.
- [ ] Live RPC compatibility and deployed realm verification.
- [ ] Transaction explorer links and transaction history.
- [ ] Full end-to-end on-chain test.

## Boundary
The app is a source prototype. Mock wallet/RPC tests do not prove live chain compatibility or deployment.
