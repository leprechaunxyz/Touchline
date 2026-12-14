# Touchline — Fantasy Football on Gno.land

Touchline is a single-matchweek fantasy football competition. Managers build an XI under a fixed budget; the Gno realm validates and records squads, accepts authorised match statistics, computes fantasy points deterministically, and stores final standings.

## What is implemented

- Stateful Gno realm that assigns admin to the package deployer during realm initialization.
- Admin-managed player catalogue with deterministic insertion order; catalogue freezes after the first squad submission.
- One immutable squad per wallet: exactly 11 players, 100.0-credit cap, 1 GK, 3–5 DEF, 2–5 MID, 1–3 FWD.
- Configurable results publisher and matchweek lock lifecycle.
- Publisher submits bounded raw match statistics; the realm computes fantasy points from the scoring table below.
- Finalization is blocked until every player selected by every submitted squad has a statistics record.
- Final squad totals are persisted in the realm; leaderboard rows sort by score descending, with earlier squad submission breaking ties.
- Responsive manager frontend with player filtering/search, budget and formation validation, pitch view, scoring rules, Adena wallet connection, signed squad submission and realm-backed reads.
- Separate operator console for batched player seeding, publisher configuration, matchweek lock, per-player raw-stat entry and finalization. Privileged actions remain realm-authorized.
- Wallet-assisted **Gno mainnet** deployment helper at `web/deploy.html`. It targets `gnoland-1`, derives the permanent admin namespace from the connected Adena wallet, and verifies the deployed realm's admin and initial state.

## Current status — important

The public frontend is deployed at [Touchline on GitHub Pages](https://leprechaunxyz.github.io/Touchline/). The manager app, operator console and mainnet deployment helper are published from `web/`. The Gno realm has **not yet been deployed to mainnet**; live squad submission remains disabled in safe demo mode. Official Gno v1.8.1 formatting, linting and all 32 realm tests pass. Frontend JavaScript, the generated deployment-source bundle, static data/HTML checks, full local devnet transaction lifecycle and qeval_json decoder pass CI. Mainnet RPC status and browser CORS preflight have been checked. Live Adena signing and mainnet realm deployment remain unverified until the intended admin wallet signs.

The 24-player seed pool in `web/player-pool-2026-27.json` is a fixed snapshot, not a live feed or complete FPL catalogue. Verify and refresh it for the actual matchweek before opening entries. `web/config.js` deliberately keeps `demoMode: true` and a placeholder realm path until the mainnet realm is deployed and verified.

## Fantasy scoring

| Event | Points |
|---|---:|
| Appearance, 1–59 minutes | +1 |
| Appearance, 60+ minutes | +2 |
| Goal — GK/DEF | +6 |
| Goal — MID | +5 |
| Goal — FWD | +4 |
| Assist | +3 |
| Clean sheet (60+ minutes) — GK/DEF | +4 |
| Clean sheet (60+ minutes) — MID | +1 |
| Goalkeeper saves | +1 per 3 saves |
| Yellow card | −1 |
| Red card | −3 |
| Own goal | −2 |
| Minimum player score | 0 |

The designated results publisher is trusted for real-world match statistics. The realm enforces input bounds and scoring arithmetic but cannot independently verify match events.

## Run the frontend

From the repository root, run `python3 -m http.server 8080 --directory web` and open `http://localhost:8080`. The manager app is `/`; the separate operator console is `/operator.html`; the mainnet deployer is `/deploy.html`.

See [Mainnet deployment guide](docs/DEPLOYMENT_GUIDE.md) for wallet ownership, funding, package deployment and safe frontend activation.

## Gno realm

`realm/fantasy.gno` contains the realm. `realm/gnomod.toml` currently uses a placeholder module path; configure it to `gno.land/r/<deployer-g1-address>/fantasy` before mainnet deployment. The deployer address becomes permanent admin.

## Local validation

Run the repeatable frontend and seed-data checks from the repository root:

```sh
npm run check
```

GitHub Actions runs frontend/static checks plus official Gno formatting, lint, 32 realm tests and a local devnet lifecycle smoke test.

Install the official Gno toolchain using the [getting started guide](https://docs.gno.land/builders/getting-started/). From `realm/`, run:

```sh
gno fmt ./...
gno lint ./...
gno test ./...
gnodev .
```

## Mainnet release gates

- [x] Official formatter, linter and all 32 realm tests pass in CI.
- [x] Full admin, publisher and manager transaction lifecycle passes on local devnet.
- [x] Local negative cases reject duplicate squads, catalogue mutation after submission, premature finalization and duplicate stats.
- [ ] Confirm final package path and intended permanent admin wallet.
- [ ] Simulate mainnet addpkg and confirm sufficient gas and storage deposit.
- [ ] Deploy realm to Gno mainnet (`gnoland-1`).
- [ ] Verify mainnet admin, realm status, package metadata and read queries.
- [ ] Activate the mainnet frontend only after successful deployment verification.
- [ ] Seed and independently verify the selected matchweek player catalogue.
- [ ] Verify Adena manager/operator calls and complete a live end-to-end mainnet lifecycle.
- [ ] Record realm URL, deployment transaction, source commit and demo video.

Mainnet RPC: `https://rpc.gno.land:443`; chain ID: `gnoland-1`; gnoweb: `https://gno.land`.

## Trust and security model

Gno enforces roster constraints, direct-wallet caller checks, admin/publisher permissions, matchweek lifecycle, bounded statistics, deterministic scoring and persistent score records. It does not prove that publisher-supplied match statistics are true. The publisher address and trust assumption must be disclosed. Admin is captured from the realm deployer during `init(cur realm)`; deploy with the intended permanent admin wallet.
