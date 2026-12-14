# Touchline mainnet deployment guide

The launch target is **Gno mainnet (`gnoland-1`)**. Testnet deployment is not a release prerequisite. Local validation is complete: official Gno v1.8.1 format, lint, 32 realm tests, local devnet transaction lifecycle and qeval_json adapter checks pass in CI. Mainnet package deployment and live Adena signing are not yet verified.

## Permanent ownership rule

The realm assigns its permanent admin during `init(cur realm)` to the package deployer. Deploy only from the wallet that should own and operate Touchline. The address-based namespace is:

`gno.land/r/<deployer-g1-address>/fantasy`

This admin cannot be changed in the MVP. Never deploy from a disposable CI key, third-party relayer or wallet you do not control. Never share a seed phrase or private key.

## Public frontend and mainnet deployer

- Public frontend: [Touchline](https://leprechaunxyz.github.io/Touchline/)
- Mainnet deployment helper: [Deploy Touchline to Gno mainnet](https://leprechaunxyz.github.io/Touchline/deploy.html)
- Mainnet chain ID: `gnoland-1`
- Mainnet RPC: `https://rpc.gno.land:443`
- Mainnet explorer: [gno.land](https://gno.land)

The deployment helper bundles the current Gno realm sources, connects to Adena, derives the deployer's address namespace, requests a mainnet AddPackage transaction and verifies the resulting realm admin and initial state. The helper has not yet been verified with a live Adena signing session. A transaction broadcast is not considered success; execution and on-chain verification are required.

## 1. Confirm the deployer wallet

Connect the intended admin wallet in Adena. Confirm the displayed `g1...` address and derived realm path before signing. Ensure Adena is connected to Gno mainnet (`gnoland-1`).

Mainnet has no faucet. The wallet must hold unlocked GNOT for transaction gas and package storage deposit. Check the current balance against the expected costs before proceeding.

## 2. Simulate the package deployment

The official Gno deployment workflow uses `gnokey maketx addpkg`. From the repository root, prepare the module path for the intended address:

```sh
node scripts/configure-deployment.mjs <deployer-g1-address> mainnet prepare
```

Then from `realm/`, simulate the deployment before broadcasting:

```sh
gnokey maketx addpkg \
  -pkgpath "gno.land/r/<deployer-g1-address>/fantasy" \
  -pkgdir . \
  -chainid gnoland-1 \
  -remote https://rpc.gno.land:443 \
  -simulate only \
  <local-key-name>
```

Use the simulation output to set adequate `-gas-wanted`, `-gas-fee` and storage-deposit ceiling. Do not guess the required deposit. Gno charges gas and locks a storage deposit based on package bytes; the current documentation describes storage pricing and the `-max-deposit` cap. Confirm the current mainnet parameters and simulation output immediately before signing.

If deploying through the browser helper, review the full transaction details in Adena and confirm the wallet's fee/deposit estimate is sufficient. Reject the transaction if the network, realm path, admin address or requested amount is unexpected.

## 3. Deploy and verify

After approving the AddPackage transaction, wait for execution. Record the transaction hash and verify the realm directly against mainnet:

```sh
gnokey query vm/qeval \
  -data "gno.land/r/<deployer-g1-address>/fantasy.GetAdminSummary()" \
  -remote https://rpc.gno.land:443

gnokey query vm/qeval \
  -data "gno.land/r/<deployer-g1-address>/fantasy.GetMatchweekStatus()" \
  -remote https://rpc.gno.land:443
```

Confirm:
- The package exists at the exact address-derived path.
- The admin summary equals the intended deployer wallet.
- Matchweek status is `OPEN`.
- Catalogue and manager counts are initially empty.
- Read-only query responses match the expected schema.

Do not activate the live manager frontend until these checks pass.

## 4. Configure and activate the mainnet frontend

After deployment verification, configure the public frontend with the actual deployer address:

```sh
node scripts/configure-deployment.mjs <deployer-g1-address> mainnet activate
npm run check
```

This sets chain ID `gnoland-1`, mainnet RPC, address-derived realm path and `demoMode: false`, and updates GnoConnect metadata in the manager and operator pages. Commit and publish this configuration only after the realm is verified.

## 5. Operate the competition

1. Verify and refresh the fixed 24-player snapshot for the chosen matchweek before opening entries.
2. Connect the deployer/admin wallet to the operator console.
3. Seed the player catalogue in four-player batches and independently verify IDs, positions and prices.
4. Configure the results-publisher wallet; verify its address on-chain.
5. Open the manager app and submit one 11-player squad from a separate manager wallet.
6. Confirm the immutable squad is readable from mainnet.
7. Close registration and lock the matchweek from the admin wallet.
8. Publisher enters each player's raw statistics once; corrections are not supported.
9. Finalize results and independently verify leaderboard totals.

The local devnet smoke test covers this lifecycle. The mainnet deployment and live multi-wallet lifecycle remain release gates; do not describe the competition as live until those gates pass.

## Mainnet transaction and storage costs

Gno transactions pay gas, and package deployment also locks a storage deposit. The deposit is proportional to stored bytes and is separate from gas. Use `-simulate only` and current mainnet parameters to estimate costs; do not rely on a fixed deposit guess. Mainnet has no faucet.

## Adena integration contract

The browser client follows the Adena API shape previously checked against official developer documentation:

- `AddEstablish("Touchline")` requests domain authorization.
- `GetAccount()` supplies the connected account and active chain.
- `DoContract({ messages, memo, networkInfo })` submits wallet-signed transactions.
- The UI only reports a transaction as executed when Adena returns a successful execution response with `data.deliverTx`; a broadcast-only response is not completion.

This is an API-contract check, not proof of a live browser-extension session. Live signing and mainnet transaction execution must be verified before launch.

## Official references

- [Gno getting started and shared-network deployment](https://docs.gno.land/builders/getting-started/)
- [Gno transaction and AddPackage reference](https://docs.gno.land/users/interact-with-gnokey/)
- [Gno storage deposits](https://docs.gno.land/resources/storage-deposit/)
- [Gno network information](https://docs.gno.land/resources/gnoland-networks/)
- [Adena connection](https://docs.adena.app/integrations/establish-connection)
- [Adena account response](https://docs.adena.app/integrations/get-account-info)
- [Adena sign and send](https://docs.adena.app/integrations/transactions/sign-and-send-a-transaction)
