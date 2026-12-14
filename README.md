# Touchline — Fantasy Football on Gno.land

Touchline is a single-matchweek fantasy football competition prototype. Managers build an XI under a fixed budget; the Gno realm validates and records squads, accepts authorised match statistics, computes fantasy points deterministically, and stores final standings.

## What is implemented

- Stateful Gno realm that assigns admin to the package deployer during realm initialization.
- Admin-managed player catalogue with deterministic insertion order; catalogue freezes after the first squad submission.
- One immutable squad per wallet: exactly 11 players, 100.0-credit cap, 1 GK, 3–5 DEF, 2–5 MID, 1–3 FWD.
- Configurable results publisher and matchweek lock lifecycle.
- Publisher submits bounded raw match statistics; the realm computes fantasy points from the scoring table below.
- Finalization is blocked until every player selected by every submitted squad has a statistics record.
- Final squad totals are persisted in the realm; leaderboard rows sort by score descending, with earlier squad submission breaking ties.
- Responsive manager frontend with player filtering/search, budget and formation validation, pitch view, scoring rules, Adena wallet connection, signed squad submission and realm-backed reads.
- Separate operator console for batched player seeding, publisher configuration, matchweek lock, per-player raw-stat entry and finalization. All privileged actions remain realm-authorized.
- Wallet-assisted Onyx deployment helper at `web/deploy.html`; it bundles the current realm sources, derives the deployer namespace from the connected Adena wallet and verifies the on-chain admin after deployment. Run it locally with `python3 -m http.server 8080 --directory web` and open `/deploy.html`.

## Current status — important

The **frontend preview is deployed** at [touchline-leprechaunxyz-3113.vercel.app](https://touchline-leprechaunxyz-3113.vercel.app/). The manager app and operator console are live on the Vercel preview; that preview currently uses the team's Vercel SSO protection. A public GitHub Pages workflow is prepared but paused until the repository's Pages source is enabled as **GitHub Actions** in Settings → Pages. The Onyx-only wallet deployment helper is committed in `web/deploy.html` and can be run locally; it has not yet reached the hosted preview because the Vercel free daily deployment API quota was reached. The Gno realm has not yet been deployed to a shared network, and live squad submission remains disabled in safe demo mode. Official Gno v1.8.1 formatting, linting and all 32 realm tests pass. Frontend JavaScript, the generated deployment-source bundle, and static data/HTML checks pass in CI. The full local devnet transaction lifecycle and qeval_json decoder have passed CI; after one intermittent `invalid package path` smoke-startup failure, a diagnostic rerun passed the full lifecycle again. Mainnet and Onyx RPC status plus browser CORS preflight are verified. Live Adena extension signing, Onyx deployment/lifecycle and mainnet deployment remain unverified.

The 24-player seed pool in `web/player-pool-2026-27.json` is a fixed snapshot, not a live feed or complete FPL catalogue. Recheck it before choosing a matchweek. `web/config.js` deliberately keeps `demoMode: true` and a placeholder realm path, so live submission is disabled until the realm is tested and deployed.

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

From the repository root, run `python3 -m http.server 8080 --directory web` and open `http://localhost:8080`. The manager app is `/`; the separate operator console is `/operator.html`. No package installation is required.

See [Deployment guide](docs/DEPLOYMENT_GUIDE.md) for address-based realm setup, Onyx faucet, addpkg deployment and safe frontend activation.

## Gno realm

`realm/fantasy.gno` contains the realm. `realm/gnomod.toml` currently uses the local/demo path `gno.land/r/demo/fantasy`; replace it with the deployer's address-based namespace before deployment.

## Local validation

Run the repeatable frontend and seed-data checks from the repository root:

```sh
npm run check
```

GitHub Actions runs frontend/static checks plus official Gno formatting, lint, 32 realm tests and a local devnet lifecycle smoke test. The latest source run passed; Onyx and mainnet remain separate release gates.


Install the official Gno toolchain using the [getting started guide](https://docs.gno.land/builders/getting-started/). From `realm/`, run:

```sh
gno fmt ./...
gno lint ./...
gno test ./...
gnodev .
```

The source includes 32 roster, scoring, statistics, catalogue, publisher-address, authorization-policy and leaderboard tests; these pass under the official Gno v1.8.1 toolchain in GitHub Actions.

## Mainnet release gates

- Run official formatter, linter and tests; resolve all compile/API errors.
- [x] Exercise admin, publisher and manager transactions on local devnet (CI smoke test).
- [ ] Rehearse the same lifecycle on Onyx testnet.
- Verify Adena and RPC integration against a deployed realm.
- Seed and verify the selected matchweek player catalogue.
- Deploy to Gno mainnet (`gnoland-1`) with the intended funded deployer wallet.
- Record realm URL, deployment transaction, source commit and demo video.

Mainnet RPC: `https://rpc.gno.land:443`; gnoweb: `https://gno.land`. Testnet Onyx: `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`.

## Trust and security model

Gno enforces roster constraints, direct-wallet caller checks, admin/publisher permissions, matchweek lifecycle, bounded statistics, deterministic scoring and persistent score records. It does not prove that publisher-supplied match statistics are true. The publisher address and trust assumption must be disclosed. Admin is captured from the realm deployer during `init(cur realm)`; deploy with the intended admin wallet.
