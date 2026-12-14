# Touchline — hackathon submission draft

## Project title
Touchline: Fantasy Football on Gno.land

## Short description
Build an 11-player Premier League fantasy squad under a 100.0-credit budget. Touchline uses a Gno realm to enforce roster rules, lock entries, calculate fantasy points from publisher-submitted match stats and publish deterministic standings.

## Problem
Fantasy competitions rely on a central operator to enforce squad rules, freeze entries and calculate standings. Participants have limited visibility into how rules and scores are applied.

## Solution
Touchline moves core competition rules and state into a Gno realm. Managers submit one immutable XI; the realm enforces budget and formation constraints, locks the matchweek, accepts bounded match statistics from an authorised publisher, computes points using a fixed scoring table and exposes a deterministic leaderboard.

## Why Gno is core
The realm owns admin and publisher permissions, player catalogue and freeze point, immutable squads, budget/formation validation, matchweek lifecycle, bounded raw-stat records, deterministic scoring, manager totals and stable leaderboard ordering.

## Trust model
The authorised results publisher is trusted to report real-world football statistics. Gno enforces bounds, permissions and scoring arithmetic but cannot independently prove that a reported goal, assist, clean sheet or card occurred.

## Current preview status

The manager/operator frontend is deployed on Vercel at [Touchline](https://touchline-leprechaunxyz-3113.vercel.app/), but the team account's SSO protection currently prevents anonymous judge access. A public GitHub Pages workflow is prepared; the repository owner must enable Pages with source set to GitHub Actions before publication. The Onyx deployment helper is committed at `web/deploy.html` and can be run locally. The app remains in `demoMode: true`; the realm is not yet deployed to Onyx or mainnet, and the wallet-signed live competition flow remains a release gate. Do not present this preview as a live on-chain competition until the deployment and wallet rehearsal are complete.

## Demo walkthrough
1. Deploy the realm from the intended admin wallet; `init(cur realm)` records the deployer as admin.
2. Open the separate operator console and connect the deployer wallet.
3. Seed the 24-player snapshot in four-player wallet-approved batches.
4. Configure the results-publisher wallet and verify its address on-chain.
5. Open the manager app, connect Adena and build an 11-player 4–4–2 under budget.
6. Submit a squad and show wallet approval, transaction reference and realm-backed squad reload.
7. Close registration and lock the matchweek from the operator console.
8. Connect the publisher wallet, enter raw stats (including zero-stat non-appearances), and show duplicate-entry protection.
9. Finalize and show the realm-computed leaderboard.
10. Explain the publisher trust assumption and why Gno enforces scoring arithmetic rather than proving match events.

## Submission links — fill only after verified
- Public repository: https://github.com/leprechaunxyz/Touchline
- Mainnet realm path: PENDING
- Mainnet gnoweb URL: PENDING
- Deployment transaction: PENDING
- Demo video: PENDING
- Live frontend: PENDING

## Eligibility / release gate
- [x] Official Gno v1.8.1 formatter/linter checks and 32 realm tests pass in CI.
- [ ] Operator console batch seeding, role gating, raw stats and finalization pass on Onyx.
- [x] Local devnet transaction lifecycle passes in CI.
- [ ] Adena and live RPC adapter verified.
- [ ] Mainnet realm deployed under intended deployer namespace.
- [ ] Mainnet URL and transaction evidence captured.
- [x] Public repository created and source files committed.
- [ ] Demo video shows live deployed realm, not mocks.
- [ ] DoraHacks BUIDL details include repo, realm path, mainnet URL and demo.
