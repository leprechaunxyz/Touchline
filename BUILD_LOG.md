# Build log

## 2026-12-14 — Initial build and contract
- Fresh fantasy football manager MVP; no reuse of Verse8 implementation.
- Scope: one competition, one matchweek, 11-player XI, 100.0-credit budget, 1 GK / 3–5 DEF / 2–5 MID / 1–3 FWD.
- Implemented stateful Gno realm, deployer-captured admin (replaced the initial first-caller prototype), admin-managed catalogue, immutable squad submission, publisher permissions, matchweek lock, raw-stat validation, deterministic fantasy scoring and finalized leaderboard.
- Added Gno tests for squad validation, scoring, stats bounds and leaderboard ordering. Tests are source-only and have not been executed with official Gno toolchain.

## 2026-12-14 — Frontend prototype
- Built responsive player pool, position filters, search, budget tracking, formation validation, pitch lineup, scoring rules and leaderboard view.
- Added 24-player 2026/27 FPL seed subset. It is a fixed snapshot, not a live data feed.
- Added Adena connect/account display, signed SubmitSquad call path and qeval RPC read adapter.
- Added primitive string realm query helpers for player catalogue, matchweek state and manager squad.
- Mocked wallet/RPC browser tests passed in the authoring environment. This does not prove real Adena extension compatibility, live RPC response shape or a successful on-chain transaction.

## Release gates — current status
- [x] Official Gno v1.8.1 formatter and linter.
- [x] Official Gno v1.8.1 realm test suite (27 tests).
- [x] Frontend JavaScript, seed-data and HTML static checks.
- [ ] Local devnet lifecycle and multi-identity authorization tests.
- [ ] Onyx testnet rehearsal.
- [ ] Real Adena extension and live RPC integration.
- [ ] Mainnet deployment to gnoland-1.
- [ ] Public realm URL and transaction evidence.
- [ ] Live demo video and DoraHacks submission.

## Known trust assumption
The designated results publisher supplies real-world match statistics. The realm validates bounds and computes points but cannot independently verify football events. Corrections after stats submission are unsupported in this MVP.

## Environment limitation
The authoring environment did not have `gno`, `gnokey` or `gnodev` installed and outbound downloads were unavailable. Do not treat source tests as passed until run with the official toolchain.


## 2026-12-14 — CI baseline and RPC error handling
- Added a repeatable `npm run check` script for JavaScript syntax and player-catalogue schema/integrity checks.
- Added a GitHub Actions workflow for frontend checks; the frontend static-check step subsequently passed in run #71.
- Updated the RPC adapter to inspect `response.ResponseBase.Error` as well as top-level JSON-RPC errors. Gno documentation confirms ABCI application errors can arrive inside HTTP 200 responses.
- The authoring container still lacks the Gno toolchain and cannot reach live RPC endpoints. The official Gno toolchain is installed and run in GitHub Actions; live-chain release gates remain open.


## 2026-12-14 — Deployment identity, query correctness and catalogue hardening
- Replaced public first-caller admin initialization with deployer-captured ownership in `init(cur realm)`, following the current Gno realm initialization guidance.
- Removed the ineffective `cur.IsCurrent()` self-check from crossing functions; retained `cur.Previous().IsUserCall()` to enforce direct wallet calls for manager/admin/publisher actions.
- Corrected the frontend's manager-squad qeval expression to cast the bech32 string to Gno's native `address` type.
- Added deterministic player insertion order and a compact one-call catalogue summary; frontend no longer assumes player IDs are contiguous or issues one RPC request per player.
- Reconciled pre-connection draft selections against the realm catalogue when a wallet connects; existing on-chain squads are loaded as authoritative.
- Added delimiter validation for catalogue text and a regression test so pipe/semicolon/newline characters cannot corrupt the compact query encoding.
- Updated README, integration specification, operator runbook and release checklist to reflect the deployer-admin model and the new query contract.
- These are source changes reviewed against current documentation. Official Gno compilation/tests and live RPC/Adena execution remain unverified.

- Follow-up security correction: removed ineffective `cur.IsCurrent()` checks from admin/publisher guards. Current Gno interrealm guidance says the function's own `cur` is always current; direct-wallet restrictions are enforced using `cur.Previous().IsUserCall()` and identity is derived from `cur.Previous().Address()`.

- Added a separate operator console at `web/operator.html` for deployer/admin and results-publisher workflows: batched player seeding, publisher configuration, matchweek lock, one-time raw-stat entry and finalization.
- Added scalar `SetPlayerStatsRaw` and read-only operator summaries so the browser can submit stats without serializing a Gno struct argument.
- Operator UI checks the on-chain admin/publisher addresses and manager count before enabling privileged controls; the realm remains the final authorization boundary.
- Operator console is disabled while `demoMode: true`. It has not been run against a live Adena wallet or deployed realm.

## 2026-12-14 — Operator console and CI verification
- Added a separate operator console linked from the manager app. It supports four-player seed batches, publisher configuration, matchweek locking, per-player raw-stat submission and finalization.
- Added scalar stats entrypoint and read-only role/status summaries so the operator UI can use primitive qeval and wallet-call arguments.
- Operator controls are gated by on-chain admin/publisher identity and matchweek state; the realm remains authoritative and rejects unauthorized calls.
- Expanded `npm run check` to syntax-check both frontend scripts and validate player seed data, duplicate HTML IDs and local asset references.
- GitHub Actions run #62: the `npm run check` step completed successfully. This verifies frontend JavaScript syntax and static data/HTML checks only; it does not compile or test Gno.
- Remaining release blockers: official Gno formatter/linter/compiler/tests, local devnet and Onyx lifecycle, live Adena and RPC compatibility, funded deployer wallet, mainnet deployment, and demo evidence.

- Added a second GitHub Actions workflow that installs the official Gno toolchain and runs `gno fmt`, `gno lint` and `gno test` against the realm package. The new workflow has been committed; its first run is pending verification.

## 2026-12-14 — Official Gno CI passes
- Fixed CI toolchain setup by providing `GNOROOT` pointing at the matching Gno v1.8.1 source tree, which supplies the standard-library sources required by the formatter/linter/test runner.
- GitHub Actions Gno run #6 completed successfully: toolchain install/version, `gno fmt ./...` with no diff, `gno lint ./...`, and `gno test ./...` all passed.
- Gno test output: `ok . 1.03s`; 25 test functions are present in the source.
- Frontend/static workflow run #71 also completed successfully on the same contract source commit.
- This is verified source/toolchain validation. Local devnet transaction lifecycle, live Adena/RPC integration, Onyx rehearsal and mainnet deployment remain outstanding.


## 2026-12-14 — Authorization policy tests
- Added explicit pure-policy tests for deployer-admin authorization, configured-publisher authorization, admin publisher fallback, rejection of unrelated wallets and rejection of non-user callers.
- First attempt to assert panics across a realm boundary was not recoverable by the test helper; replaced it with focused policy-function tests while preserving the direct-wallet gate in the public crossing functions.
- Gno v1.8.1 CI run #18 passed formatting, lint and the expanded 32-test realm suite. Frontend static checks run #88 are also executing on this source revision.
- Full multi-identity transaction rehearsal is still a local-devnet/Onyx release gate; pure policy tests do not replace it.

## 2026-12-14 — Direct-wallet context verification
- Added successful direct-wallet context tests using Gno's `testing.SetRealm(NewUserRealm(...))` and `cross(cur)` test pattern for the deployer-admin, configured publisher and admin publisher-fallback paths.
- Added pure authorization-policy tests for unrelated wallet rejection and non-user caller rejection.
- Gno v1.8.1 CI run #24 passed format, lint and the 32-test realm suite. Frontend static workflow run #94 also passed.
- A failed earlier test attempted to recover a panic thrown across a realm boundary; Gno's boundary semantics made that unsuitable. The suite now tests the policy helper for rejection and the live realm context for authorized direct-wallet cases.
- Remaining authorization gate: a full multi-wallet transaction rehearsal on local devnet/Onyx, including actual rejection of a MsgRun/other-realm caller.

## 2026-12-14 — Matchweek lifecycle tests
- Extracted the internal matchweek lock and finalization transitions from their wallet-authenticated entrypoints, keeping authorization at the public boundary.
- Added tests for successful lock gating, squad closure after lock, finalized score aggregation and leaderboard output.
- Gno v1.8.1 CI run #31 passed format, lint and the expanded 32-test realm suite. Frontend static workflow run #101 passed as well.
- The tests cover deterministic lifecycle logic; local devnet/Onyx transaction rehearsal and live wallet/RPC integration remain outstanding.

## 2026-12-14 — Full local devnet lifecycle verified
- Added `scripts/devnet-smoke.sh` to CI. It creates an ephemeral local test key (mnemonic output suppressed), starts `gnodev`, deploys the realm with that key as deployer/admin, and drives actual wallet-signed `gnokey` transactions.
- Successful lifecycle: deploy → seed 11 players → set publisher → submit squad → lock → submit all 11 raw-stat records → finalize → query leaderboard.
- Expected rejections verified on the local chain: duplicate squad submission, catalogue mutation after first squad, finalization before stats, and duplicate player-stat submission.
- Final query verified matchweek status `FINALIZED` and leaderboard `1|<local-admin>|63`; manager squad query returned all 11 IDs and score 63.
- Gno v1.8.1 run #42 passed formatter, lint, all 32 realm tests and the local devnet lifecycle step. Frontend static run #112 passed.
- This is real transaction execution on an ephemeral local Gno node, not a public-chain deployment. Onyx, live Adena/RPC and mainnet remain outstanding.

## 2026-12-14 — Live qeval_json envelope verified and frontend decoder fixed
- Extended the local devnet smoke test to call `vm/qeval_json` through actual JSON-RPC and decode the base64 `ResponseBase.Data`.
- The test exposed the real response shape: an object with `results[0]` containing the TypedValue, not a bare array. The manager and operator frontends were both corrected from `[0].V.value` to `results[0].V.value`.
- Verified status, admin address, compact player catalogue, manager squad using `address("g1...")`, and finalized leaderboard through local RPC.
- Gno workflow run #55 passed format, lint, all 32 realm tests, full local transaction lifecycle and qeval_json adapter test. Frontend static run #125 passed.
- Public RPC/CORS and live Adena remain unverified; local node success is not a substitute for Onyx/mainnet integration.

## 2026-12-14 — Public RPC checks and deployment configuration
- Added a public-network smoke check for both mainnet and Onyx. CI confirmed wildcard CORS, POST, content-type and JSON-RPC status; reported chain IDs `gnoland-1` and `onyx-1`.
- Added `scripts/configure-deployment.mjs` to set the address-based realm namespace, chain ID, RPC and GnoConnect metadata while keeping demo mode enabled until an explicit `activate` run.
- Added an isolated configuration test that exercises Onyx prepare/activate and mainnet prepare without mutating the real repository.
- Updated the devnet smoke test to copy the realm into a temporary workspace and force the demo namespace there, so CI continues to pass after a real deployer namespace is configured.
- Static workflow run #148 passed. Gno workflow run #78 passed: format, lint, 32 realm tests, full local devnet lifecycle, local qeval_json decoder, and informational public RPC checks.
- Public RPC status/CORS are verified; public qeval_json and signed Onyx/mainnet transactions remain outstanding.


## 2026-12-14 — Adena transaction hardening and deployer helper
- Compared the browser integration against Adena's official developer documentation for `AddEstablish`, `GetAccount`, `DoContract`, `/vm.m_call`, and `/vm.m_addpkg` message formats.
- Both manager and operator clients now validate the Adena account response and require an executed transaction result (`code: 0`, `status: success`, `data.deliverTx`) before displaying a successful wallet action. Mempool-only broadcasts are not described as completed execution.
- Added a browser-based Onyx deployment helper at `web/deploy.html`. It derives the address-based realm path from the connected Adena wallet, deploys the two Gno source files with `/vm.m_addpkg`, and verifies the on-chain admin and initial OPEN state.
- Added deterministic deployment-bundle generation and a CI check that the bundled Gno sources match `realm/fantasy.gno` and `realm/frontend_queries.gno` exactly.
- Static CI passes the deployer JavaScript syntax, bundle consistency, configuration, player seed and HTML integrity checks.
- A flaky devnet smoke run exposed a startup race between the RPC status endpoint and package deployment. The smoke script now waits for `GetAdminSummary()` to return the expected deployer before proceeding; the full local transaction lifecycle passed again after this fix.

## 2026-12-14 — Frontend preview and public hosting gates
- Created a Vercel project linked to `leprechaunxyz/Touchline` and verified the manager page, operator console, scripts, styles and player catalogue return HTTP 200.
- The Vercel project inherits team SSO protection, so the preview is not anonymously accessible to hackathon judges. The Vercel deployment API also reached its free daily deployment quota; the newest deployer helper is committed but not yet on that hosted preview.
- Added a GitHub Pages workflow for a public static preview. Its first run confirmed the repository has no Pages site configured (GitHub returned 404 from the Pages endpoint). The workflow is manual-only until the owner enables Settings → Pages → Source: GitHub Actions.
- Updated README, deployment guide, release checklist, hackathon submission draft and Notion execution log to distinguish the working Vercel preview from public hosting, local devnet verification, and unverified Onyx/mainnet deployment.
- No public-chain transaction has been sent. Keep `web/config.js` in demo mode until the intended admin signs an Onyx deployment and the complete Onyx lifecycle is verified.
