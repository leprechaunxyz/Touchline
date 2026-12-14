import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [deployer, network = "onyx", mode = "prepare"] = process.argv.slice(2);
if (!deployer || !/^g1[0-9a-z]{20,}$/.test(deployer)) {
  throw new Error("Usage: node scripts/configure-deployment.mjs <deployer-g1-address> <onyx|mainnet> [prepare|activate]");
}
if (!["onyx", "mainnet"].includes(network)) throw new Error("Network must be onyx or mainnet");
if (!["prepare", "activate"].includes(mode)) throw new Error("Mode must be prepare or activate");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const modulePath = "gno.land/r/" + deployer + "/fantasy";
const configPath = path.join(root, "web", "config.js");
const moduleFile = path.join(root, "realm", "gnomod.toml");
const networkConfig = network === "mainnet"
  ? { chainId: "gnoland-1", rpcUrl: "https://rpc.gno.land:443" }
  : { chainId: "onyx-1", rpcUrl: "https://rpc.onyx.testnets.gno.land:443" };

let moduleText = fs.readFileSync(moduleFile, "utf8");
if (!/^module\s*=\s*".+"$/m.test(moduleText)) throw new Error("Could not locate module declaration in realm/gnomod.toml");
moduleText = moduleText.replace(/^module\s*=\s*".+"$/m, 'module = "' + modulePath + '"');
fs.writeFileSync(moduleFile, moduleText);

let config = fs.readFileSync(configPath, "utf8");
config = config.replace(/chainId:\s*'[^']*'/, "chainId: '" + networkConfig.chainId + "'");
config = config.replace(/rpcUrl:\s*'[^']*'/, "rpcUrl: '" + networkConfig.rpcUrl + "'");
config = config.replace(/realmPath:\s*'[^']*'/, "realmPath: '" + modulePath + "'");
if (mode === "activate") config = config.replace(/demoMode:\s*(true|false)/, "demoMode: false");
else config = config.replace(/demoMode:\s*(true|false)/, "demoMode: true");
fs.writeFileSync(configPath, config);

for (const page of ["index.html", "operator.html"]) {
  const pagePath = path.join(root, "web", page);
  let html = fs.readFileSync(pagePath, "utf8");
  html = html.replace(/<meta name="gnoconnect:rpc" content="[^"]*">/, '<meta name="gnoconnect:rpc" content="' + networkConfig.rpcUrl + '">');
  html = html.replace(/<meta name="gnoconnect:chainid" content="[^"]*">/, '<meta name="gnoconnect:chainid" content="' + networkConfig.chainId + '">');
  fs.writeFileSync(pagePath, html);
}

console.log("Touchline deployment configured:");
console.log("  Network: " + network + " (" + networkConfig.chainId + ")");
console.log("  Realm:   " + modulePath);
console.log("  RPC:     " + networkConfig.rpcUrl);
console.log("  Mode:    " + (mode === "activate" ? "LIVE (only after successful deployment)" : "DEMO (safe until deployment is verified)"));
