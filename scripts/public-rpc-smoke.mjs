const rpc = "https://rpc.gno.land:443/";
const origin = "http://localhost:8080";

const preflight = await fetch(rpc, {
  method: "OPTIONS",
  headers: {
    Origin: origin,
    "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": "content-type"
  }
});
const allowOrigin = preflight.headers.get("access-control-allow-origin");
const allowMethods = preflight.headers.get("access-control-allow-methods") || "";
const allowHeaders = preflight.headers.get("access-control-allow-headers") || "";
console.log("Mainnet RPC preflight:", {
  status: preflight.status,
  allowOrigin,
  allowMethods,
  allowHeaders
});
if (allowOrigin !== "*" && allowOrigin !== origin) {
  throw new Error("Mainnet RPC does not advertise CORS access for " + origin);
}
if (!allowMethods.toUpperCase().includes("POST")) {
  throw new Error("Mainnet RPC preflight does not allow POST");
}
if (!allowHeaders.toLowerCase().includes("content-type")) {
  throw new Error("Mainnet RPC preflight does not allow content-type");
}

const response = await fetch(rpc, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "status", params: {} })
});
if (!response.ok) throw new Error("Mainnet RPC status request failed: " + response.status);
const body = await response.json();
if (body.error) throw new Error(body.error.message || "Mainnet JSON-RPC error");
const network = body.result?.node_info?.network;
if (network !== "gnoland-1") throw new Error("Unexpected mainnet chain ID: " + network);
console.log("Mainnet RPC status passed; network:", network);
