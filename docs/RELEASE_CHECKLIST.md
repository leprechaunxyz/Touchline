# Release checklist

Touchline is not ready to be represented as a live dApp until every required gate below is evidenced.

## A. Source and toolchain
- [ ] Install the official Gno toolchain from the current Gno documentation.
- [ ] Run `gno fmt ./...` and commit formatter changes.
- [ ] Run `gno lint ./...`; resolve all findings.
- [ ] Run `gno test ./...`; capture the complete output.
- [ ] Confirm the Gno GitHub Actions workflow completes successfully on the release commit.
- [ ] Confirm the module path and realm package path are correct.
- [ ] Run frontend static checks: `npm run check`.

## B. Contract review
- [ ] Verify the deployer is captured as admin by `init(cur realm)` on the target toolchain and test that a different wallet cannot perform admin actions.
- [ ] Verify direct-wallet checks and admin/publisher authorization with multiple test identities.
- [ ] Verify duplicate submissions, invalid formations, budget overflow, stats bounds, missing stats, and finalization behavior.
- [ ] Decide whether the no-corrections publisher workflow is acceptable for the chosen matchweek; if not, implement and test a correction/approval design before launch.
- [ ] Verify gas and storage costs for catalogue seeding, submissions and finalization.

## C. Frontend integration
- [ ] Confirm the Adena API method names, return envelopes and signed call shape against the current wallet version, including multi-message seeding and scalar stats entry.
- [ ] Confirm RPC ABCI query response envelope and qeval_json Amino payload against the target network.
- [ ] Verify all qeval expressions against the deployed realm.
- [ ] Confirm wallet address is passed to the manager-squad query in the format accepted by Gno.
- [ ] Test wallet rejection, RPC failure, malformed response and no-squad states.
- [ ] Keep `demoMode: true` until all above pass.

## D. Testnet and mainnet
- [ ] Deploy on Onyx using the intended admin wallet and verify the realm captured that deployer as admin.
- [ ] Seed and independently verify every player record and price.
- [ ] Configure a separate results publisher wallet.
- [ ] Complete a full lifecycle: squad submission → lock → stats → finalize → leaderboard.
- [ ] Rehearse failure paths and capture transaction hashes.
- [ ] Only then deploy to mainnet with the intended funded wallet.
- [ ] Publish realm path, source commit, transaction evidence and demo.

## E. Competition integrity
- [ ] Select a real matchweek and freeze the player pool before entries open.
- [ ] Verify the seed subset against an authoritative current player list; it is not a complete live catalogue.
- [ ] Publish scoring rules, publisher identity/trust model, correction policy, tie-break rule and submission deadline.
- [ ] Do not promise prizes, payouts or trustless match-data verification; these are outside this MVP.

## Deployment safety note
The realm assigns admin during `init(cur realm)` using the previous realm's address, which Gno documents as the package deployer during realm creation. This removes the public first-caller claim path. Still verify this behavior on the pinned toolchain and test that non-deployer wallets cannot call admin methods before mainnet.
