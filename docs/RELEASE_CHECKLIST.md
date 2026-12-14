# Release checklist

Touchline is not ready to be represented as a live dApp until every required gate below is evidenced.

## A. Source and toolchain
- [ ] Install the official Gno toolchain from the current Gno documentation.
- [x] Run `gno fmt ./...` and confirm no formatter diff.
- [x] Run `gno lint ./...`; no findings.
- [x] Run `gno test ./...`; all 32 realm tests pass in CI.
- [x] Confirm Gno and frontend GitHub Actions checks pass on the current contract source commit.
- [ ] Confirm the module path and realm package path are correct.
- [x] Run frontend static checks: `npm run check`.

## B. Contract review
- [x] Verify `init(cur realm)` captures the deployer as admin in the local devnet deployment; target-network confirmation remains pending.
- [x] Verify direct-wallet checks and admin/publisher authorization with Gno test contexts; live multi-wallet chain rehearsal remains pending.
- [x] Verify duplicate submissions, invalid formations, budget overflow, stats bounds, missing stats, and finalization behavior in the 32-test suite.
- [ ] Decide whether the no-corrections publisher workflow is acceptable for the chosen matchweek; if not, implement and test a correction/approval design before launch.
- [ ] Verify gas and storage costs for catalogue seeding, submissions and finalization.

## C. Frontend integration
- [x] Verify `AddEstablish`, `GetAccount`, `DoContract`, `/vm.m_call`, `networkInfo` and multi-message request shapes against Adena's current official developer docs.
- [x] Require Adena's executed-transaction response (`deliverTx`) before the UI reports a wallet action as successful; distinguish mempool-only broadcast responses.
- [ ] Test the actual installed Adena extension: connect, account response, network switch, rejected signature, successful squad call, multi-message seed and scalar stats call.
- [x] Confirm RPC ABCI query response envelope and qeval_json Amino payload against local gnodev; target-network qeval remains pending.
- [x] Verify qeval expressions against the local deployed realm.
- [ ] Verify all qeval expressions against the target public realm.
- [x] Confirm wallet address is cast to Gno `address` for manager-squad query on local RPC.
- [ ] Test wallet rejection, RPC failure, malformed response and no-squad states.
- [x] Keep `demoMode: true` until live wallet and target-network gates pass.

## E. Hosting and deployment preparation
- [x] Create a Vercel project linked to the public GitHub repository and verify the manager and operator static assets return HTTP 200.
- [x] Build the Adena Onyx deployment helper and verify its embedded source bundle matches the current Gno realm source in CI.
- [ ] Enable GitHub Pages in repository Settings → Pages with source set to GitHub Actions, then publish the public frontend preview.
- [ ] Publish the updated deployment helper to the hosted frontend; the current Vercel deployment is behind team SSO and the free deployment API quota has been reached.

## D. Testnet and mainnet
- [ ] Deploy on Onyx using the intended admin wallet and verify the realm captured that deployer as admin.
- [ ] Seed and independently verify every player record and price.
- [ ] Configure a separate results publisher wallet.
- [x] Complete a full lifecycle on local gnodev: squad submission → lock → stats → finalize → leaderboard.
- [ ] Repeat the full lifecycle on Onyx.
- [x] Local devnet negative cases: duplicate squad, post-submission catalogue mutation, premature finalization and duplicate stats were rejected.
- [ ] Rehearse Onyx failure paths and capture transaction hashes.
- [ ] Only then deploy to mainnet with the intended funded wallet.
- [ ] Publish realm path, source commit, transaction evidence and demo.

## E. Competition integrity
- [ ] Select a real matchweek and freeze the player pool before entries open.
- [ ] Verify the seed subset against an authoritative current player list; it is not a complete live catalogue.
- [ ] Publish scoring rules, publisher identity/trust model, correction policy, tie-break rule and submission deadline.
- [ ] Do not promise prizes, payouts or trustless match-data verification; these are outside this MVP.

## Deployment safety note
The realm assigns admin during `init(cur realm)` using the previous realm's address, which Gno documents as the package deployer during realm creation. This removes the public first-caller claim path. Still verify this behavior on the pinned toolchain and test that non-deployer wallets cannot call admin methods before mainnet.
