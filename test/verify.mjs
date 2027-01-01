import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import {
  SAMPLE_HARDENED_GHA,
  SAMPLE_LEGACY_TRAVIS,
  SAMPLE_UNPINNED_GHA,
  auditTravisConfig,
  calculateTravisTco,
  migrateTravisConfig,
  scanLocalCiWorkspace,
} from "../src/travisEngine.js";
import {
  buildZipBuffer,
  evaluateTransferReceipt,
  signKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

async function requestLocal(method, reqPath, { body = null, headers = {} } = {}) {
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}${reqPath}`, {
      method,
      headers: body ? { "content-type": "application/json", ...headers } : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("1. Travis audit blocks legacy secure: & unpinned GHA and passes hardened workflow", () => {
  const legacy = auditTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS, filename: ".travis.yml" });
  assert.equal(legacy.verdict, "BLOCK");
  assert.ok(legacy.secureCount >= 2);
  assert.ok(legacy.findings.some((f) => f.ruleId === "TRV-01"));
  assert.ok(legacy.findings.some((f) => f.ruleId === "TRV-02"));

  const unpinned = auditTravisConfig({ configText: SAMPLE_UNPINNED_GHA, filename: ".github/workflows/ci.yml" });
  assert.equal(unpinned.verdict, "BLOCK");
  assert.ok(unpinned.findings.some((f) => f.ruleId === "TRV-09"));

  const clean = auditTravisConfig({ configText: SAMPLE_HARDENED_GHA, filename: ".github/workflows/ci.yml" });
  assert.equal(clean.verdict, "PASS");
  assert.equal(clean.score, 100);
});

test("2. Transpiler converts .travis.yml into SHA-pinned PASS GitHub Actions YAML", () => {
  const out = migrateTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS });
  assert.equal(out.ok, true);
  assert.equal(out.targetVerdict, "PASS");
  assert.equal(out.targetScore, 100);
  assert.ok(out.secretsToMigrate.length >= 2);
  assert.ok(out.workflowYaml.includes("11bd71901bbe5b1630ceea73d27597364c9af683"));
  assert.ok(out.workflowYaml.includes("cancel-in-progress: true"));
});

test("3. TCO calculator computes annual savings vs Travis CI", () => {
  const tco = calculateTravisTco({ travisMonthlyUsd: 249, privateMonthlyMinutes: 2500, repoVisibility: "private" });
  assert.equal(tco.ok, true);
  assert.ok(tco.annualSavingsOnGhaUsd > 2500);
  assert.ok(tco.annualSavingsOnSelfHostedUsd > 2900);
});

test("4. HTTP router serves 200 HTML/discovery/guides and 402 x402 endpoints", async () => {
  const home = await requestLocal("GET", "/");
  assert.equal(home.status, 200);
  assert.ok(home.text.includes("dashboard.psyverse.fun/tracker.js"));

  const health = await requestLocal("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(JSON.parse(health.text).mcpTools, 4);

  for (const ep of ["/api/travis/audit", "/api/travis/migrate", "/api/travis/tco"]) {
    const r = await requestLocal("POST", ep, { body: {} });
    assert.equal(r.status, 402);
    assert.ok(r.headers.get("payment-required"));
  }
  const fix = await requestLocal("GET", "/api/travis/fixtures");
  assert.equal(fix.status, 402);
});

test("5. MCP Streamable HTTP tools/list has 4 read-only annotated tools", async () => {
  const res = await requestLocal("POST", "/mcp", {
    body: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
  });
  assert.equal(res.status, 200);
  const tools = JSON.parse(res.text).result.tools;
  assert.equal(tools.length, 4);
  for (const t of tools) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.inputSchema.additionalProperties, false);
  }
});

test("6. ZIP builder, HMAC kit token, and Arbitrum USDT receipt verifier", () => {
  const zip = buildZipBuffer();
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const tok = signKitToken({ txHash: "0x" + "b".repeat(64), chain: "arbitrum", symbol: "USDT", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);

  const paddedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
  const receipt = {
    status: "0x1",
    logs: [
      {
        address: EVM_PAYMENT_CHAINS.arbitrum.tokens.USDT,
        topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", "0x0", paddedTo],
        data: "0x" + (19_000_000n).toString(16),
      },
    ],
  };
  const check = evaluateTransferReceipt(receipt, EVM_PAYMENT_CHAINS.arbitrum, 19);
  assert.equal(check.verified, true);
  assert.equal(check.symbol, "USDT");
});

test("7. CLI --stdio and --scan-dir work offline", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "travismint-"));
  fs.writeFileSync(path.join(tmp, ".travis.yml"), SAMPLE_LEGACY_TRAVIS);
  const scan = scanLocalCiWorkspace(tmp);
  assert.equal(scan.verdict, "BLOCK");
  fs.rmSync(tmp, { recursive: true, force: true });

  const cli = spawnSync(
    process.execPath,
    [path.join(PROJECT_ROOT, "bin/cli.mjs"), "--stdio"],
    {
      input: `${JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list", params: {} })}\n`,
      encoding: "utf8",
    }
  );
  assert.equal(cli.status, 0);
  assert.equal(JSON.parse(cli.stdout.trim()).result.tools.length, 4);
});
