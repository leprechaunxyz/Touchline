# Release checklist

Touchline must not be represented as a live dApp until the mainnet gates below are evidenced.

## A. Source and toolchain
- [x] Official Gno formatter and linter pass.
- [x] All 32 realm tests pass in CI.
- [x] Frontend static checks and deployment-bundle consistency pass.
- [x] Local devnet transaction lifecycle passes in CI.
- [ ] Confirm the final module path and intended permanent admin wallet.

## B. Contract review
- [x] Verify `init(cur realm)` captures the deployer as admin in local devnet.
- [x] Verify direct-wallet checks and admin/publisher authorization in Gno tests.
- [x] Verify duplicate submissions, invalid formations, budget overflow, stats bounds, missing stats and finalization behavior in tests.
- [ ] Decide whether the no-corrections publisher workflow is acceptable for the chosen matchweek; otherwise implement and test a correction/approval design before launch.
- [ ] Simulate mainnet deployment and record gas/storage requirements.
- [ ] Confirm the deployer has sufficient unlocked GNOT.

## C. Frontend integration
- [x] Check Adena connection/account/transaction request shapes against official developer documentation.
- [x] Require an executed-transaction response before reporting wallet actions as successful.
- [ ] Test the actual installed Adena extension: connect, account response, rejected signature and successful mainnet transaction.
- [x] Verify RPC ABCI query response envelope and qeval_json Amino payload against local devnet.
- [ ] Verify qeval expressions against the deployed mainnet realm.
- [ ] Test wallet rejection, RPC failure, malformed response and no-squad states on mainnet.

## D. Hosting and mainnet deployment
- [x] Public GitHub Pages frontend and deployment helper are published.
- [x] Mainnet-only deployment helper targets `gnoland-1` and `https://rpc.gno.land:443`.
- [ ] Verify the browser AddPackage request and its gas/storage deposit estimate with live Adena.
- [ ] Deploy the realm from the intended permanent admin wallet.
- [ ] Verify mainnet package path, admin, initial `OPEN` state and read queries.
- [ ] Configure the frontend with the deployed realm address and set `demoMode: false`.
- [ ] Publish the activated mainnet frontend.
- [ ] Capture deployment transaction, source commit and mainnet realm URL.

## E. Competition lifecycle
- [ ] Select the real matchweek and freeze the player pool before entries open.
- [ ] Verify the seed subset against an authoritative current player list; it is not a complete live catalogue.
- [ ] Publish scoring rules, publisher identity/trust model, correction policy, tie-break rule and submission deadline.
- [ ] Seed catalogue and independently verify player records.
- [ ] Configure results publisher.
- [ ] Test a separate manager wallet submitting an XI on mainnet.
- [ ] Verify matchweek lock, stats submission, finalization and leaderboard on mainnet.
- [ ] Record a demo video showing the deployed realm and real transactions.

## Deployment safety note

The realm assigns admin during `init(cur realm)` using the previous realm's address, which local devnet tests verify as the package deployer. Mainnet ownership must be verified immediately after deployment. The first successful deployment at the address-derived path is permanent for this MVP; do not sign until the wallet and path are confirmed.
