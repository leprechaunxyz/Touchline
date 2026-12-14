const rpc = process.env.TOUCHLINE_RPC || "http://127.0.0.1:26657/";
const realm = process.env.TOUCHLINE_REALM || "gno.land/r/demo/fantasy";
const admin = process.env.TOUCHLINE_ADMIN;
if (!admin) throw new Error("TOUCHLINE_ADMIN is required");

async function query(expression) {
  const response = await fetch(rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: {
        path: "vm/qeval_json",
        data: Buffer.from(expression, "utf8").toString("base64")
      }
    })
  });
  if (!response.ok) throw new Error("RPC HTTP status " + response.status);
  const body = await response.json();
  if (body.error) throw new Error(body.error.message || "JSON-RPC error");
  const result = body.result?.response?.ResponseBase;
  if (result?.Error) throw new Error(typeof result.Error === "string" ? result.Error : JSON.stringify(result.Error));
  if (!result?.Data) throw new Error("ABCI query returned no data");
  const values = JSON.parse(Buffer.from(result.Data, "base64").toString("utf8"));
  const value = values?.results?.[0]?.V?.value;
  if (typeof value !== "string") throw new Error("Unexpected qeval_json TypedValue envelope: " + JSON.stringify(values));
  return value;
}

const [status, adminAddress, catalogue, squad, leaderboard] = await Promise.all([
  query(realm + ".GetMatchweekStatus()"),
  query(realm + ".GetAdminSummary()"),
  query(realm + ".GetPlayerCatalogueSummary()"),
  query(realm + '.GetManagerSquadSummary(address("' + admin + '"))'),
  query(realm + ".GetLeaderboardSummary()")
]);

if (status !== "FINALIZED") throw new Error("Expected FINALIZED, got " + status);
if (adminAddress !== admin) throw new Error("Admin summary mismatch");
if (catalogue.split(";").length !== 11) throw new Error("Expected 11 catalogue rows");
if (squad !== "1,2,3,4,5,6,7,8,9,10,11|63") throw new Error("Unexpected manager squad: " + squad);
if (leaderboard !== "1|" + admin + "|63") throw new Error("Unexpected leaderboard: " + leaderboard);
console.log("Touchline qeval_json adapter passed: ResponseBase.Data → Amino TypedValue.V.value; address-cast manager query and all realm summaries verified.");
