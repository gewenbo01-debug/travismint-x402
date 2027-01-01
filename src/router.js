import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CANONICAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
  TRAVISMINT_GUIDES,
} from "./config.js";
import { buildLlmsTxt, buildMcpManifest, buildOpenApiSpec, buildX402Catalog } from "./discovery.js";
import { MCP_TOOLS, handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  SAMPLE_LEGACY_TRAVIS,
  auditTravisConfig,
  calculateTravisTco,
  generateFixtures,
  getSampleAudit,
  migrateTravisConfig,
} from "./travisEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 768) throw new Error("Payload too large");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function buildSitemapXml() {
  const urls = [
    `${CANONICAL_URL}/`,
    `${CANONICAL_URL}/report`,
    ...TRAVISMINT_GUIDES.map((g) => `${CANONICAL_URL}/guides/${g.slug}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq><priority>${u === `${CANONICAL_URL}/` ? "1.0" : "0.85"}</priority></url>`)
    .join("\n")}\n</urlset>`;
}

function send402(req, res, { amountAtomic, resourceUrl, description, bazaarMeta }) {
  const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
  const headerVal = buildCompactPaymentHeader(body);
  sendJson(req, res, 402, body, { "PAYMENT-REQUIRED": headerVal });
}

export async function routeRequest(req, res, deps = {}) {
  const urlObj = new URL(req.url || "/", CANONICAL_URL);
  const pathname = urlObj.pathname;

  if (req.method === "OPTIONS") {
    sendRaw(req, res, 204, "");
    return;
  }

  if (pathname === "/icon.svg" && (req.method === "GET" || req.method === "HEAD")) {
    const svg = fs.readFileSync(path.join(PUBLIC_DIR, "icon.svg"), "utf8");
    sendRaw(req, res, 200, svg, { "Content-Type": "image/svg+xml; charset=utf-8" });
    return;
  }

  if (pathname === "/og.png" && (req.method === "GET" || req.method === "HEAD")) {
    const ogPath = path.join(PUBLIC_DIR, "og.png");
    if (fs.existsSync(ogPath)) {
      const buf = fs.readFileSync(ogPath);
      sendRaw(req, res, 200, buf, { "Content-Type": "image/png" });
      return;
    }
    sendRaw(req, res, 404, "Not found");
    return;
  }

  if (pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) {
    sendRaw(req, res, 200, `User-agent: *\nAllow: /\nSitemap: ${CANONICAL_URL}/sitemap.xml\n`, {
      "Content-Type": "text/plain; charset=utf-8",
    });
    return;
  }

  if (pathname === "/sitemap.xml" && (req.method === "GET" || req.method === "HEAD")) {
    sendRaw(req, res, 200, buildSitemapXml(), {
      "Content-Type": "application/xml; charset=utf-8",
    });
    return;
  }

  if ((pathname === "/llms.txt" || pathname === "/skill.md") && (req.method === "GET" || req.method === "HEAD")) {
    sendRaw(req, res, 200, buildLlmsTxt(CANONICAL_URL), {
      "Content-Type": "text/markdown; charset=utf-8",
    });
    return;
  }

  if ((pathname === "/.well-known/x402" || pathname === "/.well-known/x402.json") && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, buildX402Catalog(CANONICAL_URL));
    return;
  }

  if ((pathname === "/.well-known/mcp.json" || pathname === "/.well-known/mcp/server-card.json") && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, buildMcpManifest(CANONICAL_URL));
    return;
  }

  if (pathname === "/.well-known/api-catalog" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(
      req,
      res,
      200,
      {
        linkset: [
          {
            anchor: `${CANONICAL_URL}/`,
            "service-desc": [{ href: `${CANONICAL_URL}/openapi.json`, type: "application/openapi+json" }],
            "service-doc": [{ href: `${CANONICAL_URL}/llms.txt`, type: "text/markdown" }],
          },
        ],
      },
      { "Content-Type": "application/linkset+json; charset=utf-8" }
    );
    return;
  }

  if (pathname === "/openapi.json" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, buildOpenApiSpec(CANONICAL_URL));
    return;
  }

  if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, {
      ok: true,
      service: SERVICE_NAME,
      serviceId: SERVICE_ID,
      version: SERVICE_VERSION,
      canonicalUrl: CANONICAL_URL,
      payTo: PAY_TO_ADDRESS,
      network: "eip155:8453",
      pricing: PRICING,
      mcpTools: MCP_TOOLS.length,
      kit: getKitManifest(),
    });
    return;
  }

  if (pathname === "/api/sample/audit" && (req.method === "GET" || req.method === "HEAD")) {
    const scenario = urlObj.searchParams.get("scenario") || "legacy_secure_deploy";
    sendJson(req, res, 200, getSampleAudit(scenario));
    return;
  }

  if (pathname === "/api/sample/migrate" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, migrateTravisConfig({ configText: SAMPLE_LEGACY_TRAVIS }));
    return;
  }

  if (pathname === "/api/public/audit" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    sendJson(req, res, 200, auditTravisConfig({ ...body, configText: body.configText || SAMPLE_LEGACY_TRAVIS }));
    return;
  }

  if (pathname === "/api/public/migrate" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    sendJson(req, res, 200, migrateTravisConfig({ ...body, configText: body.configText || SAMPLE_LEGACY_TRAVIS }));
    return;
  }

  if (pathname === "/api/public/tco" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    sendJson(req, res, 200, calculateTravisTco(body));
    return;
  }

  if (pathname === "/api/travis/audit" && (req.method === "POST" || req.method === "GET")) {
    const resourceUrl = `${CANONICAL_URL}/api/travis/audit`;
    const description = "10-rule Travis CI & GitHub Actions migration risk auditor (TRV-01..TRV-10) ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.auditAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "POST",
          bodyParams: { configText: SAMPLE_LEGACY_TRAVIS, filename: ".travis.yml" },
          requiredParams: [],
        },
      });
      return;
    }
    let body = {};
    if (req.method === "POST") {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { ok: false, error: err.message });
        return;
      }
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.auditAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.auditAtomic, resourceUrl, description });
      return;
    }
    const out = auditTravisConfig({ ...body, configText: body.configText || SAMPLE_LEGACY_TRAVIS });
    sendJson(req, res, 200, { ...out, settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/travis/migrate" && (req.method === "POST" || req.method === "GET")) {
    const resourceUrl = `${CANONICAL_URL}/api/travis/migrate`;
    const description = "Deterministic .travis.yml -> SHA-pinned GitHub Actions workflow transpiler ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.migrateAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "POST",
          bodyParams: { configText: SAMPLE_LEGACY_TRAVIS, workflowName: "CI" },
          requiredParams: [],
        },
      });
      return;
    }
    let body = {};
    if (req.method === "POST") {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { ok: false, error: err.message });
        return;
      }
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.migrateAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.migrateAtomic, resourceUrl, description });
      return;
    }
    const out = migrateTravisConfig({ ...body, configText: body.configText || SAMPLE_LEGACY_TRAVIS });
    sendJson(req, res, 200, { ...out, settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/travis/tco" && (req.method === "POST" || req.method === "GET")) {
    const resourceUrl = `${CANONICAL_URL}/api/travis/tco`;
    const description = "Travis CI vs GitHub Actions vs self-hosted runner TCO calculator ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.tcoAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "POST",
          bodyParams: { travisMonthlyUsd: 249, privateMonthlyMinutes: 2500, repoVisibility: "private" },
          requiredParams: [],
        },
      });
      return;
    }
    let body = {};
    if (req.method === "POST") {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { ok: false, error: err.message });
        return;
      }
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.tcoAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.tcoAtomic, resourceUrl, description });
      return;
    }
    const out = calculateTravisTco(body);
    sendJson(req, res, 200, { ...out, settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/travis/fixtures" && (req.method === "GET" || req.method === "HEAD")) {
    const resourceUrl = `${CANONICAL_URL}/api/travis/fixtures`;
    const description = "Calibrated Travis CI migration fixtures, hardened workflow & TCO benchmarks ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.fixturesAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "GET",
          queryParams: { scenario: "all" },
          requiredParams: [],
        },
      });
      return;
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.fixturesAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.fixturesAtomic, resourceUrl, description });
      return;
    }
    const out = generateFixtures();
    sendJson(req, res, 200, { ...out, settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/verify-tx" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    const result = await verifyOnChainStablecoinOrder({
      chain: body.chain || "base",
      txHash: body.txHash || "",
      fetchFn: deps.fetchFn,
    });
    sendJson(req, res, result.verified ? 200 : 402, result);
    return;
  }

  if (pathname === "/api/kit/sample-zip" && (req.method === "GET" || req.method === "HEAD")) {
    const zip = buildSampleZipBuffer();
    sendRaw(req, res, 200, zip, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="travismint-sample-kit.zip"',
    });
    return;
  }

  if (pathname === "/api/kit/download" && (req.method === "GET" || req.method === "HEAD")) {
    const token = urlObj.searchParams.get("token") || "";
    const check = verifyKitToken(token);
    if (!check.valid) {
      sendJson(req, res, 403, { ok: false, error: check.reason });
      return;
    }
    const zip = buildZipBuffer();
    sendRaw(req, res, 200, zip, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="travismint-migration-kit-v1.0.zip"',
    });
    return;
  }

  if (pathname === "/mcp") {
    if (req.method === "GET" || req.method === "HEAD") {
      sendJson(req, res, 200, {
        ...buildMcpManifest(CANONICAL_URL),
        tools: MCP_TOOLS,
      });
      return;
    }
    if (req.method === "POST") {
      let rpc = null;
      try {
        rpc = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
        return;
      }
      const reply = await handleMcpRequest(rpc);
      if (reply === null) {
        sendRaw(req, res, 202, "");
        return;
      }
      sendJson(req, res, 200, reply);
      return;
    }
  }

  if (pathname === "/badge.svg" && (req.method === "GET" || req.method === "HEAD")) {
    const score = Number(urlObj.searchParams.get("score") || 95);
    const verdict = urlObj.searchParams.get("verdict") || "PASS";
    sendRaw(req, res, 200, renderBadgeSvg({ score, verdict }), {
      "Content-Type": "image/svg+xml; charset=utf-8",
    });
    return;
  }

  if (pathname === "/report" && (req.method === "GET" || req.method === "HEAD")) {
    const scenario = urlObj.searchParams.get("scenario") || "legacy_secure_deploy";
    const target = urlObj.searchParams.get("target") || "";
    sendHtml(req, res, 200, renderReportPage({ scenario, target }));
    return;
  }

  if (pathname.startsWith("/guides/") && (req.method === "GET" || req.method === "HEAD")) {
    const slug = pathname.slice("/guides/".length).replace(/\/+$/, "");
    const guide = TRAVISMINT_GUIDES.find((g) => g.slug === slug);
    if (guide) {
      sendHtml(req, res, 200, renderGuidePage(guide));
      return;
    }
  }

  if (pathname === "/" && (req.method === "GET" || req.method === "HEAD")) {
    sendHtml(req, res, 200, renderHomePage());
    return;
  }

  sendJson(req, res, 404, { ok: false, error: "Not found", path: pathname });
}
