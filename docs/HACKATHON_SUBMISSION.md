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

## Demo walkthrough
1. Connect Adena on deployed Gno realm.
2. Browse player pool and build an 11-player 4–4–2 under budget.
3. Submit squad and show wallet approval plus transaction reference.
4. Re-read manager squad from realm and show edits disabled.
5. Show admin matchweek lock and publisher assignment.
6. Enter raw match stats for selected players, including zero-stat records.
7. Finalize and show realm-computed leaderboard.
8. Explain publisher trust assumption.

## Submission links — fill only after verified
- Public repository: https://github.com/leprechaunxyz/Touchline
- Mainnet realm path: PENDING
- Mainnet gnoweb URL: PENDING
- Deployment transaction: PENDING
- Demo video: PENDING
- Live frontend: PENDING

## Eligibility / release gate
- [ ] Official Gno formatter, linter and realm tests pass.
- [ ] Local devnet transaction lifecycle passes.
- [ ] Adena and live RPC adapter verified.
- [ ] Mainnet realm deployed under intended deployer namespace.
- [ ] Mainnet URL and transaction evidence captured.
- [x] Public repository created and source files committed.
- [ ] Demo video shows live deployed realm, not mocks.
- [ ] DoraHacks BUIDL details include repo, realm path, mainnet URL and demo.
