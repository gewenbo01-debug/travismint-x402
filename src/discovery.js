import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
  TRAVISMINT_GUIDES,
} from "./config.js";
import {
  SAMPLE_LEGACY_TRAVIS,
  calculateTravisTco,
  getSampleAudit,
  migrateTravisConfig,
} from "./travisEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      maxAmountRequired: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      resource: resourceUrl,
      description,
      mimeType: "application/json",
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/travis/audit`,
      pricing: "$0.01 USDC (Base)",
      description:
        "10-rule Travis CI & GitHub Actions migration risk auditor (TRV-01..TRV-10: secure: blobs, RCE hooks, SHA pinning, EOL dist) ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.auditAtomic,
        "10-rule Travis CI Migration Risk Auditor ($0.01 Base USDC)",
        `${baseUrl}/api/travis/audit`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/travis/migrate`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Deterministic .travis.yml to SHA-pinned GitHub Actions workflow transpiler with secret rotation ledger ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.migrateAtomic,
        ".travis.yml -> Hardened GitHub Actions Transpiler ($0.01 Base USDC)",
        `${baseUrl}/api/travis/migrate`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/travis/tco`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Travis CI vs GitHub Actions vs $5 self-hosted runner TCO & payback calculator ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.tcoAtomic,
        "CI Runner Migration TCO & Savings Calculator ($0.01 Base USDC)",
        `${baseUrl}/api/travis/tco`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/travis/fixtures`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Calibrated Travis CI migration fixtures, hardened GitHub Actions reference & TCO benchmarks ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Travis CI Migration Fixtures ($0.01 Base USDC)",
        `${baseUrl}/api/travis/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Travis CI Shutdown Migration Auditor & Hardened CI Transpiler`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Audit .travis.yml secret traps (TRV-01..TRV-10), transpile to SHA-pinned GitHub Actions CI, and calculate CI runner TCO via x402 ($0.01), MCP & CLI.",
    url: baseUrl,
    mcpEndpoint: `${baseUrl}/mcp`,
    transport: "streamable-http",
    repository: GITHUB_REPO_URL,
    paymentPortal: PAYMENT_PORTAL,
    payTo: PAY_TO_ADDRESS,
    hub: HUB_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleAudit = getSampleAudit("legacy_secure_deploy");
  const sampleMigrate = migrateTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS });
  const sampleTco = calculateTravisTco({ travisMonthlyUsd: 249, privateMonthlyMinutes: 2500 });

  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "10-rule Travis CI shutdown migration auditor (TRV-01..TRV-10), SHA-pinned GitHub Actions transpiler, and CI runner TCO calculator.",
      "x-guidance":
        "Use free GET /api/sample/audit for calibrated demos. Call POST /api/travis/audit, /api/travis/migrate, /api/travis/tco, or GET /api/travis/fixtures ($0.01 Base USDC) for paid x402 workflows, or connect Streamable HTTP MCP at /mcp.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Service health & pricing metadata", responses: { 200: { description: "Healthy JSON payload" } } },
      },
      "/api/sample/audit": {
        get: {
          summary: "Free calibrated Travis CI migration sample audit",
          parameters: [{ name: "scenario", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "Sample audit output" } },
        },
      },
      "/api/travis/audit": {
        post: {
          summary: "10-rule Travis CI & GitHub Actions migration risk auditor",
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    configText: { type: "string" },
                    filename: { type: "string" },
                  },
                },
                example: { configText: SAMPLE_LEGACY_TRAVIS, filename: ".travis.yml" },
              },
            },
          },
          responses: {
            200: { description: "CI audit scorecard", content: { "application/json": { example: sampleAudit } } },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
      "/api/travis/migrate": {
        post: {
          summary: "Deterministic .travis.yml -> SHA-pinned GitHub Actions workflow transpiler",
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    configText: { type: "string" },
                    workflowName: { type: "string" },
                  },
                },
                example: { configText: SAMPLE_LEGACY_TRAVIS, workflowName: "CI" },
              },
            },
          },
          responses: {
            200: { description: "Transpiled hardened workflow & secret inventory", content: { "application/json": { example: sampleMigrate } } },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
      "/api/travis/tco": {
        post: {
          summary: "Travis CI vs GitHub Actions vs self-hosted runner TCO calculator",
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    travisMonthlyUsd: { type: "number" },
                    privateMonthlyMinutes: { type: "number" },
                    repoVisibility: { type: "string" },
                  },
                },
                example: { travisMonthlyUsd: 249, privateMonthlyMinutes: 2500, repoVisibility: "private" },
              },
            },
          },
          responses: {
            200: { description: "CI TCO breakdown", content: { "application/json": { example: sampleTco } } },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
      "/api/travis/fixtures": {
        get: {
          summary: "Calibrated Travis CI migration fixtures & benchmarks",
          parameters: [{ name: "scenario", in: "query", required: false, schema: { type: "string" } }],
          "x-payment-info": {
            protocols: ["x402"],
            pricing: { currency: "USDC", network: "eip155:8453", amount: "0.01" },
          },
          responses: {
            200: { description: "Fixtures JSON" },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
    },
    "x-guides": TRAVISMINT_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Deterministic .travis.yml risk auditor (TRV-01..TRV-10), SHA-pinned GitHub Actions transpiler & CI runner TCO gate.

## Free Endpoints & Discovery
- Landing & Transpiler: ${baseUrl}/
- Free Sample Audit: ${baseUrl}/api/sample/audit?scenario=legacy_secure_deploy
- Shareable Report: ${baseUrl}/report
- README Badge SVG: ${baseUrl}/badge.svg
- MCP Streamable HTTP: ${baseUrl}/mcp
- MCP Manifest: ${baseUrl}/.well-known/mcp.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- x402 Catalog: ${baseUrl}/.well-known/x402.json

## Paid x402 v2 Endpoints ($0.01 Base USDC)
- POST ${baseUrl}/api/travis/audit
- POST ${baseUrl}/api/travis/migrate
- POST ${baseUrl}/api/travis/tco
- GET ${baseUrl}/api/travis/fixtures

## Offline CLI & Local stdio MCP
\`\`\`bash
npx -y github:gewenbo01-debug/travismint-x402 --audit --scenario legacy_secure_deploy
npx -y github:gewenbo01-debug/travismint-x402 --migrate
npx -y github:gewenbo01-debug/travismint-x402 --stdio
\`\`\`

## Self-Hosted MIT Kits & Bundle
- $19 MIT Travis CI Migration & Hardening Kit: ${baseUrl}/#kit-checkout
- $9 Starter Pack / $59 All-128-Kit Bundle: ${HUB_URL}
`;
}
