import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "touchline-deploy-config-"));
const files = [
  "scripts/configure-deployment.mjs",
  "realm/gnomod.toml",
  "web/config.js",
  "web/index.html",
  "web/operator.html"
];

try {
  for (const file of files) {
    const destination = path.join(temp, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, file), destination);
  }

  const address = "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5";
  const script = path.join(temp, "scripts/configure-deployment.mjs");
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    if (result.status !== 0) throw new Error(result.stderr || result.stdout || "configuration helper failed");
  };

  run(address, "mainnet", "prepare");
  let moduleText = fs.readFileSync(path.join(temp, "realm/gnomod.toml"), "utf8");
  let config = fs.readFileSync(path.join(temp, "web/config.js"), "utf8");
  assert.match(moduleText, new RegExp("gno.land/r/" + address + "/fantasy"));
  assert.match(config, /chainId: 'gnoland-1'/);
  assert.match(config, /rpcUrl: 'https:\/\/rpc\.gno\.land:443'/);
  assert.match(config, /demoMode: true/);
  for (const page of ["index.html", "operator.html"]) {
    const html = fs.readFileSync(path.join(temp, "web", page), "utf8");
    assert.match(html, /gnoconnect:chainid" content="gnoland-1"/);
    assert.match(html, /gnoconnect:rpc" content="https:\/\/rpc\.gno\.land:443"/);
  }

  run(address, "mainnet", "activate");
  config = fs.readFileSync(path.join(temp, "web/config.js"), "utf8");
  assert.match(config, /demoMode: false/);

  const testnet = spawnSync(process.execPath, [script, address, "onyx", "prepare"], { encoding: "utf8" });
  assert.notEqual(testnet.status, 0, "non-mainnet deployment targets must be rejected");
  console.log("Deployment configuration tests passed: mainnet namespace, chain/RPC metadata, safe prepare/activate gate and testnet rejection.");
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
