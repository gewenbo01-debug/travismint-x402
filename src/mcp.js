import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditTravisConfig,
  calculateTravisTco,
  migrateTravisConfig,
} from "./travisEngine.js";

const TOOL_LIST = [
  {
    name: "audit_travis_config",
    description:
      "Audit a .travis.yml or GitHub Actions workflow against 10 deterministic migration & security rules (TRV-01..TRV-10: encrypted secure: blobs, RCE hooks, mutable @vX tags, missing permissions/timeout).",
    annotations: {
      title: "Travis CI & Workflow Migration Auditor",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        configText: { type: "string", maxLength: 65536, description: "Raw .travis.yml or GitHub Actions workflow YAML text" },
        filename: { type: "string", maxLength: 128, description: "Config filename (.travis.yml or .github/workflows/ci.yml)" },
      },
    },
  },
  {
    name: "migrate_travis_to_gha",
    description:
      "Deterministically transpile a .travis.yml into a SHA-pinned, least-privilege GitHub Actions workflow with concurrency cancellation and an explicit secret rotation checklist.",
    annotations: {
      title: "Travis CI -> Hardened GitHub Actions Transpiler",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        configText: { type: "string", maxLength: 65536, description: "Raw .travis.yml content to transpile" },
        workflowName: { type: "string", maxLength: 64, description: "Target GitHub Actions workflow name (default: CI)" },
      },
    },
  },
  {
    name: "calculate_ci_migration_tco",
    description:
      "Calculate monthly and annual savings when migrating off Travis CI or CircleCI to GitHub Actions or a $5/mo self-hosted runner.",
    annotations: {
      title: "CI Runner Migration TCO Calculator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        travisMonthlyUsd: { type: "number", minimum: 0, maximum: 50000, description: "Current monthly CI spend in USD" },
        privateMonthlyMinutes: { type: "number", minimum: 0, maximum: 1000000, description: "Monthly Linux build minutes" },
        repoVisibility: { type: "string", maxLength: 16, description: "public or private" },
      },
    },
  },
  {
    name: "get_travismint_health",
    description: "Return TravisMint x402 service metadata, Base USDC settlement address, and pricing tiers.",
    annotations: {
      title: "TravisMint Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data) {
  return { jsonrpc: "2.0", id, error: data ? { code, message, data } : { code, message } };
}

export async function handleMcpRequest(rpc) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC payload");
  }
  const { id = null, method, params = {} } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const requestedVersion = params?.protocolVersion || "2026-07-28";
    return jsonRpcResult(id, {
      protocolVersion: requestedVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, version: SERVICE_VERSION },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_travismint_health") {
      return jsonRpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                service: SERVICE_NAME,
                version: SERVICE_VERSION,
                canonicalUrl: CANONICAL_URL,
                pricing: PRICING,
              },
              null,
              2
            ),
          },
        ],
      });
    }

    if (toolName === "audit_travis_config") {
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(auditTravisConfig(args), null, 2) }] });
    }

    if (toolName === "migrate_travis_to_gha") {
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(migrateTravisConfig(args), null, 2) }] });
    }

    if (toolName === "calculate_ci_migration_tco") {
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(calculateTravisTco(args), null, 2) }] });
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return jsonRpcError(id, -32601, `Unknown method: ${method}`);
}
