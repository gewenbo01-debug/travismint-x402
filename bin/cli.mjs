#!/usr/bin/env node
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import {
  SAMPLE_LEGACY_TRAVIS,
  calculateTravisTco,
  getSampleAudit,
  migrateTravisConfig,
  scanLocalCiWorkspace,
} from "../src/travisEngine.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-dir")) {
  const dir = getArg("--scan-dir", ".");
  const res = scanLocalCiWorkspace(dir);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--audit")) {
  const scenario = getArg("--scenario", "legacy_secure_deploy");
  const res = getSampleAudit(scenario);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--migrate")) {
  const res = migrateTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS });
  console.log(JSON.stringify(res, null, 2));
} else if (args.includes("--tco")) {
  const monthly = Number(getArg("--monthly", "249"));
  console.log(JSON.stringify(calculateTravisTco({ travisMonthlyUsd: monthly }), null, 2));
} else {
  console.log(
    JSON.stringify(
      {
        name: "travismint-x402",
        usage: [
          "travismint-x402 --stdio",
          "travismint-x402 --scan-dir .",
          "travismint-x402 --audit --scenario legacy_secure_deploy",
          "travismint-x402 --migrate",
          "travismint-x402 --tco --monthly 249",
        ],
      },
      null,
      2
    )
  );
}
