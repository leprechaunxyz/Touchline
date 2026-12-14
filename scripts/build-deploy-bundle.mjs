import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = [
  { name: "fantasy.gno", path: "realm/fantasy.gno" },
  { name: "frontend_queries.gno", path: "realm/frontend_queries.gno" }
];
const pkg = {
  name: "fantasy",
  files: sources.map(file => ({
    name: file.name,
    body: fs.readFileSync(path.join(root, file.path), "utf8")
  }))
};
const output = "window.TOUCHLINE_DEPLOY_PACKAGE = " + JSON.stringify(pkg, null, 2) + ";\n";
const target = path.join(root, "web", "deploy-package.js");
if (process.argv.includes("--check")) {
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== output) {
    throw new Error("web/deploy-package.js is stale; run node scripts/build-deploy-bundle.mjs and commit the result");
  }
  console.log("Deployment bundle matches the current Gno realm source.");
} else {
  fs.writeFileSync(target, output);
  console.log("Wrote web/deploy-package.js from " + sources.map(x => x.path).join(", "));
}
