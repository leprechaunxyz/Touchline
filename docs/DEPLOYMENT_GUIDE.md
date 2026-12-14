# Touchline deployment guide

This guide is for the first shared-network deployment. The local Gno toolchain, 32 realm tests, local devnet lifecycle and qeval JSON decoder are already verified in CI. Public-network deployment and live Adena signing are not yet verified.

## Important ownership rule

The realm assigns its permanent admin during `init(cur realm)` to the package deployer. Deploy from the wallet that should own the competition. Do not deploy from a disposable CI key or a third-party relayer.

The deployer's address must own the namespace:

`gno.land/r/<deployer-g1-address>/fantasy`

Never share a seed phrase or private key. A public `g1...` address is safe to share.

## Public frontend preview

The Vercel project currently applies the team's SSO protection, so its preview is not an anonymous public demo. A GitHub Pages workflow is prepared in `.github/workflows/pages.yml`, but GitHub reports that Pages has not been enabled for this repository yet.

To enable the public static preview, open the repository's **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. Then run the **Deploy public GitHub Pages preview** workflow from the Actions tab (the workflow is currently manual-only until Pages is enabled). Once the first deployment succeeds, the workflow can be switched back to deploy automatically on pushes to `main`.

## Browser-assisted Onyx deployment

The repository includes a wallet-based deployment helper at `web/deploy.html`. Until the latest frontend bundle is published to a public host, run `python3 -m http.server 8080 --directory web` from the repository root and open `http://localhost:8080/deploy.html`. It bundles the current verified realm source, connects to Adena, derives the address-based package path from the connected wallet, requests an Onyx network switch if needed, submits the `/vm.m_addpkg` transaction and verifies that the deployed realm reports the same wallet as admin and starts in `OPEN` state.

1. Open the deployer page and connect the wallet intended to own Touchline.
2. Confirm the derived `gno.land/r/<wallet-address>/fantasy` path.
3. Fund the wallet from the official Onyx faucet if necessary.
4. Approve the deployment transaction in Adena and wait for the ownership/status verification.

The deployer wallet becomes permanent admin. This helper targets Onyx only; it does not activate the manager frontend or deploy to mainnet. If you prefer the CLI route, continue with the steps below.

## 1. Prepare the deployment path

From the repository root:

```sh
node scripts/configure-deployment.mjs <deployer-g1-address> onyx prepare
```

For mainnet, use `mainnet` instead of `onyx`.

This updates:
- `realm/gnomod.toml` to the deployer's address namespace.
- `web/config.js` to the selected chain/RPC/realm.
- GnoConnect metadata in both frontend pages.

The `prepare` mode deliberately leaves `demoMode: true`. The UI stays in safe demo mode until deployment is confirmed.

## 2. Fund the Onyx test wallet

Use the official [Gno Faucet Hub](https://faucet.gno.land/), select **Onyx (onyx-1)**, enter the deployer address and complete the CAPTCHA. The faucet is rate-limited per address.

Then verify the balance:

```sh
gnokey query bank/balances/<deployer-g1-address> \
  -remote https://rpc.onyx.testnets.gno.land:443
```

Mainnet has no faucet. Do not proceed to mainnet without unlocked GNOT for gas and the package storage deposit.

## 3. Deploy the realm

Install the official Gno toolchain and use a local `gnokey` key whose address matches the deployer address. From the `realm/` directory:

```sh
gnokey maketx addpkg \
  -pkgpath "gno.land/r/<deployer-g1-address>/fantasy" \
  -pkgdir . \
  -gas-fee 5000ugnot -gas-wanted 5000000 \
  -chainid onyx-1 \
  -remote https://rpc.onyx.testnets.gno.land:443 \
  <local-key-name>
```

Use `-chainid gnoland-1` and `-remote https://rpc.gno.land:443` for mainnet. Before broadcasting, run the same `addpkg` command with `-simulate only` to estimate gas and storage deposit without submitting a transaction. Use the recommended `gas-wanted` and `gas-fee` from the simulation in the broadcast command. The current mainnet and Onyx RPC endpoints have passed status and CORS checks, but no package has been deployed to either shared network.

You can also deploy through the Gno Playground with a browser wallet such as Adena; see the official [Gno deployment guide](https://docs.gno.land/builders/getting-started/).

## 4. Verify ownership and package state

Query the deployed realm using the selected RPC:

```sh
gnokey query vm/qeval \
  -data "gno.land/r/<deployer-g1-address>/fantasy.GetAdminSummary()" \
  -remote <rpc-url>

gnokey query vm/qeval \
  -data "gno.land/r/<deployer-g1-address>/fantasy.GetMatchweekStatus()" \
  -remote <rpc-url>
```

Confirm:
- The admin summary equals the deployer address.
- Matchweek status is `OPEN`.
- The package is available in gnoweb after the network's package activation delay.

Do not enable the live frontend until those checks pass.

## 5. Activate the frontend

After the deployed realm is verified:

```sh
node scripts/configure-deployment.mjs <deployer-g1-address> onyx activate
npm run check
```

Use `mainnet activate` after a mainnet deployment. Commit the resulting module path, RPC, chain ID and `demoMode: false` configuration to GitHub.

## 6. Operate the competition

1. Open `web/operator.html` and connect the deployer/admin wallet.
2. Seed the player pool in four-player batches before the first manager submits.
3. Configure a separate results-publisher wallet.
4. Managers use the squad builder and submit their 11-player squads.
5. Admin locks the matchweek after registration closes.
6. Publisher enters each player's raw statistics once.
7. Admin or publisher finalizes the matchweek and verifies the leaderboard.

The local devnet smoke test covers this lifecycle. Repeat it on Onyx before mainnet. The fixed player pool is a 24-player 2026/27 snapshot; verify and refresh it for the actual matchweek before opening entries.

## Network references

- [Gno networks and chain IDs](https://docs.gno.land/resources/gnoland-networks/)
- [Gno deployment guide](https://docs.gno.land/builders/getting-started/)
- [Onyx faucet](https://faucet.gno.land/)

## Adena integration contract

The browser client follows the current official Adena API documentation:

- `AddEstablish("Touchline")` requests domain authorization.
- `GetAccount()` supplies the connected account under `data.address` and the active `data.chainId`.
- `DoContract({ messages, memo, networkInfo })` accepts `/vm.m_call` messages. `networkInfo` can request the configured chain and RPC.
- The UI only reports a transaction as executed when Adena returns `code: 0`, `status: "success"` and a `data.deliverTx` result. A broadcast-only result is not treated as execution confirmation.

Official references: [Adena connection](https://docs.adena.app/integrations/establish-connection), [account response](https://docs.adena.app/integrations/get-account-info), and [sign and send a transaction](https://docs.adena.app/integrations/transactions/sign-and-send-a-transaction).

This verifies the API contract against documentation, not a live browser-extension session. A real Adena connect/signing rehearsal remains a release gate.
