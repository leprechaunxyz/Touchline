const endpoints = [
  { name: "mainnet", rpc: "https://rpc.gno.land:443/", chainId: "gnoland-1" },
  { name: "Onyx", rpc: "https://rpc.onyx.testnets.gno.land:443/", chainId: "onyx-1" }
];
const origin = "http://localhost:8080";

for (const endpoint of endpoints) {
  const preflight = await fetch(endpoint.rpc, {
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
  console.log(endpoint.name + " RPC preflight:", {
    status: preflight.status, allowOrigin, allowMethods, allowHeaders
  });
  if (allowOrigin !== "*" && allowOrigin !== origin) {
    throw new Error(endpoint.name + " RPC does not advertise CORS access for " + origin);
  }
  if (!allowMethods.toUpperCase().includes("POST")) {
    throw new Error(endpoint.name + " RPC preflight does not allow POST");
  }
  if (!allowHeaders.toLowerCase().includes("content-type")) {
    throw new Error(endpoint.name + " RPC preflight does not allow content-type");
  }

  const response = await fetch(endpoint.rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "status", params: {} })
  });
  if (!response.ok) throw new Error(endpoint.name + " RPC status request failed: " + response.status);
  const body = await response.json();
  if (body.error) throw new Error(body.error.message || endpoint.name + " JSON-RPC error");
  const network = body.result?.node_info?.network;
  if (network !== endpoint.chainId) throw new Error("Unexpected " + endpoint.name + " chain ID: " + network);
  console.log(endpoint.name + " RPC status passed; network:", network);
}
