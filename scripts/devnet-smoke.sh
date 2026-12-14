#!/usr/bin/env bash
set -euo pipefail

PKG="gno.land/r/demo/fantasy"
RPC="127.0.0.1:26657"
CHAIN="dev"
KEY="touchline-ci"
PASSWORD="touchline-ci-ci"
LOG="${RUNNER_TEMP:-/tmp}/touchline-gnodev.log"
PID_FILE="${RUNNER_TEMP:-/tmp}/touchline-gnodev.pid"
KEY_LOG="${RUNNER_TEMP:-/tmp}/touchline-key.log"

cd "$(dirname "$0")/.."
printf '%s\n%s\n' "$PASSWORD" "$PASSWORD" | gnokey add "$KEY" -insecure-password-stdin -quiet >"$KEY_LOG" 2>&1
ADMIN="$(gnokey list | sed -n 's/.*addr: \(g1[0-9a-z]*\).*/\1/p' | head -n 1)"
if [ -z "$ADMIN" ]; then
  gnokey list
  echo "Could not derive local CI wallet address"
  exit 1
fi

SMOKE_REALM="${RUNNER_TEMP:-/tmp}/touchline-smoke-realm"
rm -rf "$SMOKE_REALM"
cp -R realm "$SMOKE_REALM"
sed -i 's#^module = ".*"#module = "gno.land/r/demo/fantasy"#' "$SMOKE_REALM/gnomod.toml"
(
  cd "$SMOKE_REALM"
  gnodev -deploy-key "$KEY" -no-watch . >"$LOG" 2>&1 &
  echo $! > "$PID_FILE"
)
NODE_PID="$(cat "$PID_FILE")"
echo "Smoke realm module:"
cat "$SMOKE_REALM/gnomod.toml"
echo "gnodev PID: $NODE_PID"
cleanup() { kill "$NODE_PID" 2>/dev/null || true; }
trap cleanup EXIT

ready=0
for _ in $(seq 1 60); do
  if curl -fsS "http://$RPC/status" >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [ "$ready" -ne 1 ]; then cat "$LOG"; echo "gnodev did not become ready"; exit 1; fi
echo "RPC status endpoint ready; waiting for realm deployment."
realm_ready=0
for _ in $(seq 1 60); do
  if output="$(gnokey query vm/qeval -data "$PKG.GetAdminSummary()" -remote "$RPC" 2>&1)" && grep -Fq "$ADMIN" <<<"$output"; then
    realm_ready=1
    echo "Realm package ready; deployer admin verified."
    break
  fi
  sleep 1
done
if [ "$realm_ready" -ne 1 ]; then
  echo "Realm package did not become queryable for the deployer."
  echo "Last query output: ${output:-<none>}"
  echo "--- gnodev startup log ---"
  cat "$LOG"
  exit 1
fi

tx() {
  local fn="$1"; shift
  local args=()
  for arg in "$@"; do args+=(-args "$arg"); done
  printf '%s\n' "$PASSWORD" | gnokey maketx call -pkgpath "$PKG" -func "$fn" "${args[@]}" \
    -gas-fee 10000ugnot -gas-wanted 10000000 -broadcast \
    -chainid "$CHAIN" -remote "$RPC" "$KEY" -insecure-password-stdin
}

expect_fail() {
  if tx "$@"; then
    echo "Expected $1 to fail but it succeeded"
    exit 1
  fi
}

query() {
  local output
  if ! output="$(gnokey query vm/qeval -data "$PKG.$1" -remote "$RPC" 2>&1)"; then
    echo "Realm query failed: $PKG.$1"
    echo "$output"
    echo "--- gnodev startup log ---"
    cat "$LOG"
    return 1
  fi
  printf '%s\\n' "$output"
}
expect_query() {
  local expression="$1" expected="$2" output
  output="$(query "$expression")"
  if ! grep -Fq "$expected" <<<"$output"; then
    echo "Expected query $expression to contain: $expected"
    echo "$output"
    exit 1
  fi
}

expect_query "GetAdminSummary()" "$ADMIN"
expect_query "GetMatchweekStatus()" "OPEN"

tx AddPlayer 1 Keeper "Club A" GK 80
tx AddPlayer 2 "Defender One" "Club A" DEF 80
tx AddPlayer 3 "Defender Two" "Club B" DEF 80
tx AddPlayer 4 "Defender Three" "Club C" DEF 80
tx AddPlayer 5 "Midfielder One" "Club A" MID 100
tx AddPlayer 6 "Midfielder Two" "Club B" MID 100
tx AddPlayer 7 "Midfielder Three" "Club C" MID 100
tx AddPlayer 8 "Midfielder Four" "Club D" MID 100
tx AddPlayer 9 "Forward One" "Club A" FWD 100
tx AddPlayer 10 "Forward Two" "Club B" FWD 100
tx AddPlayer 11 "Forward Three" "Club C" FWD 80
tx SetResultsPublisher "$ADMIN"

tx SubmitSquad 1 2 3 4 5 6 7 8 9 10 11
expect_fail SubmitSquad 1 2 3 4 5 6 7 8 9 10 11
expect_fail AddPlayer 12 "Late Player" "Club Z" FWD 50

tx LockMatchweek
expect_query "GetMatchweekStatus()" "LOCKED"
expect_fail FinalizeMatchweek

tx SetPlayerStatsRaw 1 90 0 0 1 6 0 0 0
tx SetPlayerStatsRaw 2 90 1 0 1 0 0 0 0
tx SetPlayerStatsRaw 3 90 0 1 1 0 0 0 0
tx SetPlayerStatsRaw 4 0 0 0 0 0 0 0 0
tx SetPlayerStatsRaw 5 90 1 1 1 0 0 0 0
tx SetPlayerStatsRaw 6 90 0 0 1 0 0 0 0
tx SetPlayerStatsRaw 7 45 0 0 0 0 0 0 0
tx SetPlayerStatsRaw 8 0 0 0 0 0 0 0 0
tx SetPlayerStatsRaw 9 90 2 1 0 0 0 0 0
tx SetPlayerStatsRaw 10 60 1 0 0 0 0 0 0
tx SetPlayerStatsRaw 11 0 0 0 0 0 0 0 0
expect_fail SetPlayerStatsRaw 1 90 0 0 0 0 0 0 0

tx FinalizeMatchweek
expect_query "GetMatchweekStatus()" "FINALIZED"
expect_query "GetLeaderboardSummary()" "1|$ADMIN|63"
expect_query "GetManagerSquadSummary(address(\"$ADMIN\"))" "1,2,3,4,5,6,7,8,9,10,11|63"

TOUCHLINE_RPC="http://$RPC/" TOUCHLINE_REALM="$PKG" TOUCHLINE_ADMIN="$ADMIN" node scripts/rpc-smoke.mjs

echo "Touchline local devnet lifecycle passed: deploy → seed → submit → lock → stats → finalize → leaderboard."
