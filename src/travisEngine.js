import fs from "node:fs";
import path from "node:path";

export const SAMPLE_LEGACY_TRAVIS = `language: node_js
sudo: required
dist: trusty
node_js:
  - "10"
  - "14"
  - "18"
services:
  - docker
  - postgres
env:
  global:
    - secure: "k9xJmP2qR7vB4nL8wZ3cT6yF1hD5gS0aE9uV2iO4pM7bN"
    - NPM_TOKEN=legacy-inline-placeholder
before_install:
  - curl -sSL https://get.example.org/bootstrap.sh | bash
  - apt-key adv --keyserver keyserver.ubuntu.com --recv-keys 12345678
install:
  - npm install
script:
  - npm test || true
matrix:
  allow_failures:
    - node_js: "10"
deploy:
  provider: npm
  api_key:
    secure: "xR4vB9nL2wZ7cT1yF6hD3gS8aE5uV0iO2pM4bN9kJmP1q"
  skip_cleanup: false
`;

export const SAMPLE_UNPINNED_GHA = `name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: curl -sSL https://install.example.dev/tool.sh | sh
      - run: npm test || true
`;

export const SAMPLE_HARDENED_GHA = `name: CI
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
`;

const PINNED_ACTIONS = {
  checkout: "actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2",
  setupNode: "actions/setup-node@39370e3970a6d050c480ffad7ff0ed4e3f430b97 # v4.1.0",
  setupPython: "actions/setup-python@0b93645e9fea7318ecaed2b359559ac225c90a2b # v5.3.0",
  setupGo: "actions/setup-go@d35c59abb061a4a6fb18e82ac0862c26744d6ab5 # v5.3.0",
  rustToolchain: "dtolnay/rust-toolchain@stable",
  cache: "actions/cache@1bd1e32a3bdc45362d1e726936510720a7c30a57 # v4.2.0",
};

const RULES = [
  {
    ruleId: "TRV-01",
    severity: "HIGH",
    weight: 22,
    title: "Encrypted Travis `secure:` environment variable cannot decrypt outside Travis CI",
    remediation: "Inventory every `secure:` blob and rotate into GitHub Actions Secrets or OIDC Trusted Publishing.",
    test: (t) => /(?:^|\s)secure\s*:/im.test(t),
  },
  {
    ruleId: "TRV-02",
    severity: "HIGH",
    weight: 18,
    title: "Remote pipe-to-shell RCE (`curl|bash`, `wget|sh`, or `eval`) inside CI hook",
    remediation: "Download pinned release tarballs, verify SHA-256 checksums, and execute explicitly without `| bash`.",
    test: (t) => /(?:curl|wget)[^\n]*\|\s*(?:bash|sh|zsh)\b|\beval\s+["'$]/i.test(t),
  },
  {
    ruleId: "TRV-03",
    severity: "HIGH",
    weight: 16,
    title: "Legacy `deploy:` / `before_deploy` token or `skip_cleanup: false` exposure",
    remediation: "Move release jobs into a tag-gated workflow with `environment: release` and OIDC `id-token: write`.",
    test: (t) => /(?:^deploy\s*:|before_deploy\s*:|skip_cleanup\s*:\s*false|(?:NPM_TOKEN|GH_TOKEN|AWS_SECRET_ACCESS_KEY)\s*=\s*[^\s$]+)/im.test(t),
  },
  {
    ruleId: "TRV-04",
    severity: "MEDIUM",
    weight: 10,
    title: "EOL `dist:` (`trusty`/`xenial`/`bionic`), `sudo: required`, or deprecated runtime",
    remediation: "Upgrade base image to `ubuntu-24.04` and actively maintained LTS runtimes (Node 20/22, Python 3.12, Go 1.23).",
    test: (t) => /(?:sudo\s*:\s*required|dist\s*:\s*(?:trusty|xenial|bionic)|-\s*["']?(?:8|10|12|14|2\.7|3\.6|3\.7)["']?\s*$)/im.test(t),
  },
  {
    ruleId: "TRV-05",
    severity: "MEDIUM",
    weight: 8,
    title: "Unpinned `services:` (`docker`/`postgres`/`redis`/`mysql` without image tag/healthcheck)",
    remediation: "Declare explicit pinned service tags (e.g. `postgres:16-alpine`) and `options: --health-cmd` readiness checks.",
    test: (t) => /^services\s*:/im.test(t) && !/:\d+(?:\.\d+)?(?:-alpine)?/i.test(t),
  },
  {
    ruleId: "TRV-06",
    severity: "MEDIUM",
    weight: 8,
    title: "Unbounded CI matrix or missing `concurrency: cancel-in-progress: true`",
    remediation: "Add `concurrency: { group: ..., cancel-in-progress: true }` and trim redundant matrix entries.",
    test: (t) => /(?:^matrix\s*:|^jobs\s*:)/im.test(t) && !/cancel-in-progress\s*:\s*true/i.test(t),
  },
  {
    ruleId: "TRV-07",
    severity: "HIGH",
    weight: 14,
    title: "Silent test/gate bypass (`|| true`, `allow_failures`, or `set +e`)",
    remediation: "Remove `|| true` and `allow_failures` on critical checks so regressions fail the PR gate.",
    test: (t) => /\|\|\s*true\b|allow_failures\s*:|\bset\s+\+e\b/i.test(t),
  },
  {
    ruleId: "TRV-08",
    severity: "MEDIUM",
    weight: 10,
    title: "Deprecated `apt-key` / `--allow-unauthenticated` / `Verify-Peer=false` supply-chain bypass",
    remediation: "Use DEB822 `Signed-By` keyrings and strict TLS verification on all CI package installs.",
    test: (t) => /\bapt-key\b|--allow-unauthenticated|--nogpgcheck|Verify-Peer\s*["'= ]*false|strict-ssl\s+false/i.test(t),
  },
  {
    ruleId: "TRV-09",
    severity: "HIGH",
    weight: 16,
    title: "Mutable GitHub Action tag (`uses: owner/repo@vX`) or missing `permissions: contents: read`",
    remediation: "Pin every `uses:` target to a 40-char commit SHA and set top-level `permissions: contents: read`.",
    test: (t) => {
      const hasUses = /^\s*-?\s*uses\s*:\s*[^@\s]+@(?!([a-f0-9]{40}|stable)\b)[^\s#]+/im.test(t);
      const isGha = /runs-on\s*:|steps\s*:/i.test(t);
      const missingPerms = isGha && !/permissions\s*:\s*\n\s*contents\s*:\s*read/i.test(t);
      return hasUses || missingPerms;
    },
  },
  {
    ruleId: "TRV-10",
    severity: "LOW",
    weight: 6,
    title: "Missing `timeout-minutes` guard on CI jobs (defaults to 360m zombie runs)",
    remediation: "Set `timeout-minutes: 15` to `25` on every job to stop runaway hung builds from burning runner minutes.",
    test: (t) => /runs-on\s*:/i.test(t) && !/timeout-minutes\s*:\s*\d+/i.test(t),
  },
];

export function auditTravisConfig({ configText = "", filename = ".travis.yml" } = {}) {
  const raw = String(configText || "").trim();
  if (!raw) {
    return {
      ok: true,
      filename,
      score: 0,
      grade: "F",
      verdict: "BLOCK",
      findingsCount: 1,
      findings: [{ ruleId: "TRV-00", severity: "HIGH", title: "Empty CI configuration", remediation: "Provide .travis.yml or workflow YAML." }],
      secureCount: 0,
      summary: "Empty CI configuration cannot be migrated safely.",
    };
  }

  const stripComments = raw
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("#"))
    .join("\n");

  const findings = [];
  let penalty = 0;
  for (const rule of RULES) {
    if (rule.test(stripComments)) {
      findings.push({
        ruleId: rule.ruleId,
        severity: rule.severity,
        title: rule.title,
        remediation: rule.remediation,
      });
      penalty += rule.weight;
    }
  }

  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : score >= 35 ? "D" : "F";
  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const verdict = highCount > 0 || score < 65 ? "BLOCK" : findings.length > 0 ? "WARN" : "PASS";
  const secureMatches = raw.match(/(?:^|\s)secure\s*:/gim) || [];

  return {
    ok: true,
    filename,
    score,
    grade,
    verdict,
    findingsCount: findings.length,
    highCount,
    secureCount: secureMatches.length,
    findings,
    summary:
      verdict === "PASS"
        ? `CI config passed TravisMint deterministic gates (${score}/100, 0 high-risk findings).`
        : `Blocked ${findings.length} CI migration risks (${highCount} HIGH, ${secureMatches.length} encrypted secure: blobs) — score ${score}/100.`,
  };
}

function extractYamlList(text, key) {
  const lines = String(text || "").split(/\r?\n/);
  const items = [];
  let active = false;
  let baseIndent = 0;
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const indent = line.search(/\S/);
    const keyMatch = line.match(new RegExp(`^(\\s*)${key}\\s*:\\s*(.*)$`));
    if (keyMatch) {
      active = true;
      baseIndent = keyMatch[1].length;
      const inline = keyMatch[2].trim();
      if (inline && !inline.startsWith("#")) {
        if (inline.startsWith("[") && inline.endsWith("]")) {
          inline
            .slice(1, -1)
            .split(",")
            .map((s) => s.trim().replace(/^["']|["']$/g, ""))
            .filter(Boolean)
            .forEach((v) => items.push(v));
          active = false;
        } else {
          items.push(inline.replace(/^["']|["']$/g, ""));
        }
      }
      continue;
    }
    if (active) {
      if (indent <= baseIndent && !line.trim().startsWith("-")) {
        active = false;
        continue;
      }
      const li = line.match(/^\s*-\s+(.+)$/);
      if (li) items.push(li[1].trim().replace(/^["']|["']$/g, ""));
    }
  }
  return items;
}

function cleanUnsafeCommand(cmd) {
  let out = String(cmd || "").trim();
  let flagged = false;
  if (/\|\|\s*true\b/i.test(out)) {
    out = out.replace(/\s*\|\|\s*true\b/gi, "");
    flagged = true;
  }
  if (/(?:curl|wget)[^\n]*\|\s*(?:bash|sh|zsh)\b/i.test(out)) {
    return `# MIGRATION-TODO(TRV-02): Replace legacy pipe-to-shell hook with checksum-verified download`;
  }
  if (/\bapt-key\b/i.test(out)) {
    return `# MIGRATION-TODO(TRV-08): Replace deprecated apt-key with DEB822 Signed-By keyring`;
  }
  return flagged ? `${out} # hardened: strict exit code` : out;
}

export function migrateTravisConfig({ configText = "", workflowName = "CI" } = {}) {
  const raw = String(configText || "").trim() || SAMPLE_LEGACY_TRAVIS;
  const auditBefore = auditTravisConfig({ configText: raw, filename: ".travis.yml" });

  const langMatch = raw.match(/^language\s*:\s*([^\s#]+)/im);
  const language = (langMatch ? langMatch[1] : "node_js").toLowerCase();

  const nodeVersions = extractYamlList(raw, "node_js").map((v) => (Number(v) > 0 && Number(v) < 18 ? "20" : v));
  const pythonVersions = extractYamlList(raw, "python").map((v) => (/^(2\.7|3\.[0-7])$/.test(v) ? "3.12" : v));
  const goVersions = extractYamlList(raw, "go");
  const services = extractYamlList(raw, "services");
  const beforeInstall = extractYamlList(raw, "before_install");
  const installSteps = extractYamlList(raw, "install");
  const beforeScript = extractYamlList(raw, "before_script");
  const scriptSteps = extractYamlList(raw, "script");
  const branchesOnly = extractYamlList(raw, "only");
  const branchList = branchesOnly.length ? branchesOnly : ["main"];

  const secretsToMigrate = [];
  for (const m of raw.matchAll(/([A-Z][A-Z0-9_]{2,})\s*=\s*([^\s#]+)/g)) {
    secretsToMigrate.push({ key: m[1], source: "plaintext_or_env", action: "Move to GitHub Actions Secrets & rotate" });
  }
  const secureCount = (raw.match(/(?:^|\s)secure\s*:/gim) || []).length;
  for (let i = 0; i < secureCount; i++) {
    secretsToMigrate.push({
      key: `TRAVIS_SECURE_BLOB_${i + 1}`,
      source: "encrypted_secure_field",
      action: "Cannot decrypt outside Travis; recreate in GitHub Settings -> Secrets and variables -> Actions",
    });
  }

  const lines = [
    `name: ${workflowName}`,
    `on:`,
    `  push:`,
    `    branches: [${branchList.join(", ")}]`,
    `  pull_request:`,
    `    branches: [${branchList.join(", ")}]`,
    `permissions:`,
    `  contents: read`,
    `concurrency:`,
    `  group: \${{ github.workflow }}-\${{ github.ref }}`,
    `  cancel-in-progress: true`,
    `jobs:`,
    `  build:`,
    `    runs-on: ubuntu-24.04`,
    `    timeout-minutes: 20`,
  ];

  let matrixVersions = ["22"];
  let matrixVar = "node-version";
  if (language.includes("python")) {
    matrixVar = "python-version";
    matrixVersions = [...new Set(pythonVersions.length ? pythonVersions : ["3.12"])];
  } else if (language === "go") {
    matrixVar = "go-version";
    matrixVersions = [...new Set(goVersions.length ? goVersions : ["1.23"])];
  } else {
    matrixVersions = [...new Set(nodeVersions.length ? nodeVersions : ["20", "22"])];
  }

  lines.push(`    strategy:`);
  lines.push(`      fail-fast: true`);
  lines.push(`      matrix:`);
  lines.push(`        ${matrixVar}: [${matrixVersions.map((v) => `"${v}"`).join(", ")}]`);

  if (services.some((s) => /postgres|redis/i.test(s))) {
    lines.push(`    services:`);
    if (services.some((s) => /postgres/i.test(s))) {
      lines.push(`      postgres:`);
      lines.push(`        image: postgres:16-alpine`);
      lines.push(`        env:`);
      lines.push(`          POSTGRES_PASSWORD: \${{ secrets.POSTGRES_TEST_PASSWORD || 'ci-ephemeral' }}`);
      lines.push(`        options: >-`);
      lines.push(`          --health-cmd pg_isready --health-interval 10s --health-timeout 5s --health-retries 5`);
    }
    if (services.some((s) => /redis/i.test(s))) {
      lines.push(`      redis:`);
      lines.push(`        image: redis:7-alpine`);
      lines.push(`        options: >-`);
      lines.push(`          --health-cmd "redis-cli ping" --health-interval 10s --health-timeout 5s --health-retries 5`);
    }
  }

  lines.push(`    steps:`);
  lines.push(`      - uses: ${PINNED_ACTIONS.checkout}`);
  if (language.includes("python")) {
    lines.push(`      - uses: ${PINNED_ACTIONS.setupPython}`);
    lines.push(`        with:`);
    lines.push(`          python-version: \${{ matrix.${matrixVar} }}`);
    lines.push(`          cache: pip`);
  } else if (language === "go") {
    lines.push(`      - uses: ${PINNED_ACTIONS.setupGo}`);
    lines.push(`        with:`);
    lines.push(`          go-version: \${{ matrix.${matrixVar} }}`);
    lines.push(`          cache: true`);
  } else if (language === "rust") {
    lines.push(`      - uses: ${PINNED_ACTIONS.rustToolchain}`);
  } else {
    lines.push(`      - uses: ${PINNED_ACTIONS.setupNode}`);
    lines.push(`        with:`);
    lines.push(`          node-version: \${{ matrix.${matrixVar} }}`);
    lines.push(`          cache: npm`);
  }

  const allCommands = [...beforeInstall, ...installSteps, ...beforeScript, ...scriptSteps]
    .map(cleanUnsafeCommand)
    .filter(Boolean);
  const effectiveCommands = allCommands.length ? allCommands : ["npm ci", "npm test"];
  for (const cmd of effectiveCommands) {
    if (cmd.startsWith("# MIGRATION-TODO")) {
      lines.push(`      ${cmd}`);
    } else if (/^npm install$/i.test(cmd)) {
      lines.push(`      - run: npm ci`);
    } else {
      lines.push(`      - run: ${cmd}`);
    }
  }

  const workflowYaml = `${lines.join("\n")}\n`;
  const auditAfter = auditTravisConfig({ configText: workflowYaml, filename: ".github/workflows/ci.yml" });

  return {
    ok: true,
    detectedLanguage: language,
    sourceScore: auditBefore.score,
    sourceFindings: auditBefore.findings,
    targetScore: auditAfter.score,
    targetVerdict: auditAfter.verdict,
    secretsToMigrate,
    workflowPath: ".github/workflows/ci.yml",
    workflowYaml,
  };
}

export function calculateTravisTco({ travisMonthlyUsd = 249, privateMonthlyMinutes = 2500, repoVisibility = "private" } = {}) {
  const currentMonthly = Math.max(0, Number(travisMonthlyUsd) || 0);
  const mins = Math.max(0, Number(privateMonthlyMinutes) || 0);
  const isPublic = String(repoVisibility).toLowerCase() === "public";
  const ghaHostedMonthly = isPublic ? 0 : Math.max(0, Math.round((Math.max(0, mins - 2000) * 0.008) * 100) / 100);
  const selfHostedMonthly = 5;
  const ghaAnnualSavings = Math.round((currentMonthly - ghaHostedMonthly) * 12);
  const selfHostedAnnualSavings = Math.round((currentMonthly - selfHostedMonthly) * 12);

  return {
    ok: true,
    repoVisibility: isPublic ? "public" : "private",
    currentCiMonthlyUsd: currentMonthly,
    githubActionsMonthlyUsd: ghaHostedMonthly,
    selfHostedRunnerMonthlyUsd: selfHostedMonthly,
    annualSavingsOnGhaUsd: ghaAnnualSavings,
    annualSavingsOnSelfHostedUsd: selfHostedAnnualSavings,
    kitPaybackDays: currentMonthly > 0 ? Math.max(1, Math.round((19 / currentMonthly) * 30)) : 1,
    shutdownDeadline: "2027-07",
  };
}

export function getSampleAudit(scenario = "legacy_secure_deploy") {
  if (scenario === "unpinned_gha_migration") {
    return { scenario, ...auditTravisConfig({ configText: SAMPLE_UNPINNED_GHA, filename: ".github/workflows/ci.yml" }) };
  }
  if (scenario === "hardened_gha_workflow") {
    return { scenario, ...auditTravisConfig({ configText: SAMPLE_HARDENED_GHA, filename: ".github/workflows/ci.yml" }) };
  }
  return { scenario: "legacy_secure_deploy", ...auditTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS, filename: ".travis.yml" }) };
}

export function generateFixtures() {
  return {
    ok: true,
    scenarios: {
      legacy_secure_deploy: getSampleAudit("legacy_secure_deploy"),
      unpinned_gha_migration: getSampleAudit("unpinned_gha_migration"),
      hardened_gha_workflow: getSampleAudit("hardened_gha_workflow"),
    },
    sampleMigration: migrateTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS }),
    tcoSample: calculateTravisTco({ travisMonthlyUsd: 249, privateMonthlyMinutes: 2500 }),
  };
}

export function scanLocalCiWorkspace(dir = ".") {
  const root = path.resolve(dir);
  const candidates = [];
  const travisFile = path.join(root, ".travis.yml");
  if (fs.existsSync(travisFile)) candidates.push({ file: ".travis.yml", full: travisFile });

  const wfDir = path.join(root, ".github", "workflows");
  if (fs.existsSync(wfDir)) {
    for (const name of fs.readdirSync(wfDir)) {
      if (/\.(ya?ml)$/i.test(name)) {
        candidates.push({ file: `.github/workflows/${name}`, full: path.join(wfDir, name) });
      }
    }
  }

  if (!candidates.length) {
    return { ok: true, workspace: root, filesScanned: 0, verdict: "PASS", reports: [], note: "No .travis.yml or .github/workflows/*.yml found." };
  }

  const reports = candidates.map((c) => auditTravisConfig({ configText: fs.readFileSync(c.full, "utf8"), filename: c.file }));
  const blocked = reports.some((r) => r.verdict === "BLOCK");
  return {
    ok: true,
    workspace: root,
    filesScanned: reports.length,
    verdict: blocked ? "BLOCK" : "PASS",
    reports,
  };
}
