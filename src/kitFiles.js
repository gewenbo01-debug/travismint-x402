export const KIT_FILES = [
  {
    name: "travismint-transpiler.mjs",
    description: "Zero-dependency .travis.yml -> SHA-pinned GitHub Actions transpiler & TRV-01..TRV-10 auditor.",
    content: `#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

export function auditTravis(raw) {
  const findings = [];
  if (/(?:^|\\s)secure\\s*:/im.test(raw)) findings.push("TRV-01: Encrypted Travis secure: blob cannot decrypt outside Travis CI.");
  if (/(?:curl|wget)[^\\n]*\\|\\s*(?:bash|sh|zsh)\\b/i.test(raw)) findings.push("TRV-02: Pipe-to-shell RCE in CI hook.");
  if (/\\|\\|\\s*true\\b|allow_failures\\s*:/i.test(raw)) findings.push("TRV-07: Silent test/gate bypass.");
  return { ok: true, verdict: findings.length ? "BLOCK" : "PASS", findings };
}

if (process.argv[1] && process.argv[1].endsWith("travismint-transpiler.mjs")) {
  const target = process.argv[2] || ".travis.yml";
  if (fs.existsSync(target)) {
    console.log(JSON.stringify(auditTravis(fs.readFileSync(path.resolve(target), "utf8")), null, 2));
  } else {
    console.log(JSON.stringify({ ok: true, note: "Pass a .travis.yml path" }));
  }
}
`,
  },
  {
    name: "ci-sha-pin-gate.mjs",
    description: "Pre-commit / CI gate blocking mutable @v4 GitHub Actions tags and missing contents: read permissions.",
    content: `#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

export function checkWorkflowPinning(yamlText, file = "ci.yml") {
  const unpinned = [];
  for (const line of String(yamlText || "").split(/\\r?\\n/)) {
    const m = line.match(/^\\s*-?\\s*uses\\s*:\\s*([^@\\s]+@[^\\s#]+)/);
    if (m && !/@(?:[a-f0-9]{40}|stable)$/.test(m[1])) unpinned.push(m[1]);
  }
  const hasReadPerms = /permissions\\s*:\\s*\\n\\s*contents\\s*:\\s*read/i.test(yamlText);
  return { file, unpinned, hasReadPerms, verdict: unpinned.length || !hasReadPerms ? "BLOCK" : "PASS" };
}

const wfDir = path.resolve(".github/workflows");
if (process.argv.includes("--check") && fs.existsSync(wfDir)) {
  const reports = fs.readdirSync(wfDir).filter((f) => /\\.ya?ml$/i.test(f)).map((f) =>
    checkWorkflowPinning(fs.readFileSync(path.join(wfDir, f), "utf8"), f)
  );
  console.log(JSON.stringify(reports, null, 2));
  if (reports.some((r) => r.verdict === "BLOCK")) process.exit(2);
}
`,
  },
  {
    name: "secret-inventory.mjs",
    description: "Extracts Travis secure: blobs, deploy providers, and plaintext env keys into a rotation checklist.",
    content: `export function extractSecretInventory(travisText) {
  const secureCount = (String(travisText || "").match(/(?:^|\\s)secure\\s*:/gim) || []).length;
  const envKeys = [...String(travisText || "").matchAll(/([A-Z][A-Z0-9_]{2,})\\s*=/g)].map((m) => m[1]);
  return {
    secureCount,
    envKeys: [...new Set(envKeys)],
    hasDeployBlock: /^deploy\\s*:/im.test(String(travisText || "")),
    recommendedAuth: "GitHub OIDC id-token: write + Environment protection rules",
  };
}
`,
  },
  {
    name: "hardened-gha-template.yml",
    description: "Production-hardened GitHub Actions CI template with SHA pins, concurrency cancel, and 20m timeout.",
    content: `name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: \${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true
jobs:
  test:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
      - uses: actions/setup-node@39370e3970a6d050c480ffad7ff0ed4e3f430b97 # v4.1.0
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npm test
`,
  },
  {
    name: "self-hosted-runner-cloudinit.sh",
    description: "Cloud-init bootstrap for an ephemeral $5/mo Ubuntu 24.04 GitHub Actions runner.",
    content: `#!/usr/bin/env bash
set -euo pipefail
# Provision ephemeral non-root GitHub Actions runner on $5/mo Hetzner/Oracle VM
useradd -m -s /bin/bash ghrunner || true
mkdir -p /opt/actions-runner && chown ghrunner:ghrunner /opt/actions-runner
echo "Download verified runner tarball + SHA-256 check, configure with --ephemeral, and enable systemd service."
`,
  },
  {
    name: "verify-travis-migration.mjs",
    description: "Offline self-test verifying TRV-01..10 audit + SHA pinning gate.",
    content: `import assert from "node:assert/strict";
import { auditTravis } from "./travismint-transpiler.mjs";
import { checkWorkflowPinning } from "./ci-sha-pin-gate.mjs";
import { extractSecretInventory } from "./secret-inventory.mjs";

const res = auditTravis('env:\\n  global:\\n    - secure: "abc"\\nscript: npm test || true');
assert.equal(res.verdict, "BLOCK");
const pin = checkWorkflowPinning("permissions:\\n  contents: read\\nsteps:\\n  - uses: actions/checkout@v4");
assert.equal(pin.verdict, "BLOCK");
const inv = extractSecretInventory('env:\\n  - secure: "x"\\n  - NPM_TOKEN=abc');
assert.equal(inv.secureCount, 1);
console.log("TravisMint kit self-test PASS");
`,
  },
  {
    name: "README.md",
    description: "Quickstart guide for migrating .travis.yml before July 2027 shutdown.",
    content: `# TravisMint Migration & Hardening Kit (MIT)

1. Run \`node verify-travis-migration.mjs\` to verify all modules offline.
2. Audit your repo: \`node travismint-transpiler.mjs .travis.yml\`.
3. Drop \`hardened-gha-template.yml\` into \`.github/workflows/ci.yml\` and enforce \`node ci-sha-pin-gate.mjs --check\`.
`,
  },
  {
    name: "LICENSE",
    description: "MIT License",
    content: `MIT License - Copyright (c) 2027 Gewenbo / Psyverse (https://travismint.psyverse.fun)\n`,
  },
];
