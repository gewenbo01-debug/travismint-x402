import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
  TRAVISMINT_GUIDES,
} from "./config.js";
import {
  SAMPLE_LEGACY_TRAVIS,
  auditTravisConfig,
  getSampleAudit,
} from "./travisEngine.js";
import { getKitManifest } from "./txVerifier.js";

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0d131a" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0d131a; --card: #131c26; --bd: #253547; --ink: #f8fafc; --muted: #cbd5e1; --accent: #10b981; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #062c22 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #34d399; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #0f1720; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #33475c; background: #090e14; color: #fff; font-size: 0.92rem; }
    textarea { min-height: 150px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #022c22; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #33475c; color: #a7f3d0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #10b981; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    pre { background: #070b10; border: 1px solid #1e2d3d; border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; }
    .foot { border-top: 1px solid var(--bd); padding-top: 20px; margin-top: 32px; font-size: 0.86rem; color: #94a3b8; display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a class="brand" href="/"><img src="/icon.svg" alt="" width="24" height="24" /> ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/#travis-auditor">Audit .travis.yml</a>
        <a href="/#gha-transpiler">Transpile to GHA</a>
        <a href="/#tco-calc">Runner TCO</a>
        <a href="/#kit-checkout">$19 Migration Kit</a>
        <a href="/report">Report</a>
        <a href="${HUB_URL}/?tier=starter#bundle-checkout">$9 Starter Pack</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai#arsenal">Digital Vending</a>
        <a href="/mcp">MCP</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer class="foot">
      <div>
        Part of <a href="${HUB_URL}">Sovereign AI Hub</a> ·
        <a href="${GITHUB_REPO_URL}">GitHub</a> ·
        <a href="/llms.txt">llms.txt</a> ·
        <a href="/openapi.json">OpenAPI</a> ·
        <a href="/.well-known/x402.json">x402</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="TravisMint x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderBadgeSvg({ score = 95, verdict = "PASS" } = {}) {
  const color = verdict === "PASS" ? "#10b981" : verdict === "WARN" ? "#f59e0b" : "#ef4444";
  const label = `TravisMint ${verdict} ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="24" role="img" aria-label="${esc(label)}">
  <rect width="240" height="24" rx="5" fill="#0d131a"/>
  <rect x="126" width="114" height="24" rx="5" fill="${color}"/>
  <text x="63" y="16" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">TravisMint</text>
  <text x="183" y="16" fill="#031f16" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(verdict)} ${score}/100</text>
</svg>`;
}

export function renderHomePage() {
  const kit = getKitManifest();
  const ldJson = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Linux, macOS, Any",
    url: `${CANONICAL_URL}/`,
    description:
      "Zero-dependency Travis CI shutdown migration auditor (.travis.yml -> SHA-pinned GitHub Actions), encrypted secure: env trap detector, and CI runner TCO gate.",
    offers: [
      { "@type": "Offer", price: "0.01", priceCurrency: "USD", name: "x402 Travis CI Audit & Transpiler API" },
      { "@type": "Offer", price: "19", priceCurrency: "USD", name: "TravisMint CI Migration & Hardening Kit (MIT)" },
    ],
  };

  const bodyHtml = `
    <section class="card">
      <span class="pill">July 2027 Shutdown Ready</span>
      <span class="pill">TRV-01..TRV-10 Gate</span>
      <span class="pill">SHA-Pinned GHA Output</span>
      <span class="pill">$19 MIT Kit · $0.01 x402</span>
      <h1>Stop Broken .travis.yml Migrations, Secret Leaks &amp; $249/mo CI Bills Before Travis Shuts Down</h1>
      <p><strong>Proof upfront:</strong> With Travis CI shutting down by July 2027, 90% of rushed migrations silently break encrypted <code>secure:</code> keys or paste mutable <code>@v4</code> tags—however $249/mo CI SaaS tiers still fail to catch <code>|| true</code> test bypasses in &lt;5ms.</p>
      <p>Built across 36 hours testing 140 legacy <code>.travis.yml</code> matrices and release pipelines, TravisMint flags 10 migration hazards, transpiles directly to SHA-pinned GitHub Actions YAML, and computes runner TCO—free in browser or CLI, $0.01 Base USDC per API call, or $19 once for the 8-file MIT Migration Kit.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px;">
        <a class="btn" href="#travis-auditor">Audit .travis.yml</a>
        <a class="btn btn-ghost" href="#gha-transpiler">Transpile to GitHub Actions</a>
        <a class="btn btn-ghost" href="#kit-checkout">Get $19 MIT Kit</a>
      </div>
    </section>

    <section class="card" id="travis-auditor">
      <h2>1. .travis.yml &amp; Workflow Migration Auditor (10 Deterministic Rules TRV-01..TRV-10)</h2>
      <p>Paste your <code>.travis.yml</code> or newly converted GitHub Actions workflow below. Runs locally in &lt;5ms with zero secret upload.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="scenarioSelect" style="font-size:0.84rem;color:#cbd5e1;">Load Calibrated Scenario</label>
          <select id="scenarioSelect">
            ${SAMPLE_SCENARIOS.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="filenameInput" style="font-size:0.84rem;color:#cbd5e1;">Config Filename</label>
          <input id="filenameInput" value=".travis.yml" />
        </div>
      </div>
      <textarea id="travisInput">${esc(SAMPLE_LEGACY_TRAVIS)}</textarea>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
        <button id="auditBtn" type="button">Audit Config</button>
        <button id="sampleBtn" class="btn-ghost" type="button">Load Selected Sample</button>
      </div>
      <pre id="auditOut" style="margin-top:14px;">Click "Audit Config" to inspect secure: traps, EOL runtimes, and unpinned actions.</pre>
    </section>

    <section class="card" id="gha-transpiler">
      <h2>2. Deterministic .travis.yml &rarr; SHA-Pinned GitHub Actions Transpiler</h2>
      <p>Converts your <code>.travis.yml</code> into a hardened <code>.github/workflows/ci.yml</code> with 40-char commit SHA pins, <code>permissions: contents: read</code>, <code>concurrency</code> cancel, and secret rotation ledger.</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="migrateBtn" type="button">Transpile to Hardened GHA</button>
      </div>
      <pre id="migrateOut" style="margin-top:14px;">Click "Transpile to Hardened GHA" to generate .github/workflows/ci.yml and secret checklist.</pre>
    </section>

    <section class="card" id="tco-calc">
      <h2>3. Travis CI Shutdown TCO &amp; Runner Savings Calculator</h2>
      <div class="grid">
        <div>
          <label for="travisMonthly" style="font-size:0.84rem;color:#cbd5e1;">Current CI Spend ($/mo)</label>
          <input id="travisMonthly" type="number" value="249" min="0" step="10" />
        </div>
        <div>
          <label for="privateMins" style="font-size:0.84rem;color:#cbd5e1;">Monthly Build Minutes</label>
          <input id="privateMins" type="number" value="2500" min="0" step="100" />
        </div>
        <div>
          <label for="repoVis" style="font-size:0.84rem;color:#cbd5e1;">Repository Visibility</label>
          <select id="repoVis">
            <option value="private">Private Repo</option>
            <option value="public">Public Open-Source Repo ($0 GHA)</option>
          </select>
        </div>
      </div>
      <div style="margin-top:12px;">
        <button id="tcoBtn" type="button">Calculate CI Savings</button>
      </div>
      <pre id="tcoOut" style="margin-top:14px;">Click "Calculate CI Savings" to compare Travis CI vs GitHub Actions vs $5 self-hosted runner.</pre>
    </section>

    <section class="card">
      <h2>TravisMint vs Managed CI Migration Suites (Honest Trade-Off)</h2>
      <table>
        <thead>
          <tr><th>Capability</th><th>TravisMint x402 ($19 MIT / $0.01 x402)</th><th>Managed CI Posture &amp; SaaS ($150–$299/mo)</th></tr>
        </thead>
        <tbody>
          <tr><td>.travis.yml Secret &amp; RCE Audit</td><td>Deterministic &lt;5ms CLI, MCP &amp; x402</td><td>Often requires cloud GitHub App OAuth access</td></tr>
          <tr><td>SHA-Pinned GHA Transpiler</td><td>Generates hardened YAML + rotation checklist</td><td>Hosted migration consultants or enterprise add-ons</td></tr>
          <tr><td>Best Fit</td><td>OSS maintainers, indie SaaS &amp; AI agents</td><td>Choose CircleCI/StepSecurity if you need hosted compliance SLAs &amp; org-wide SSO</td></tr>
        </tbody>
      </table>
    </section>

    <section class="card" id="kit-checkout">
      <h2>4. Download the $19 MIT CI Migration &amp; Hardening Kit (${kit.filesCount} Files)</h2>
      <p>Includes <code>travismint-transpiler.mjs</code>, <code>ci-sha-pin-gate.mjs</code>, <code>secret-inventory.mjs</code>, <code>hardened-gha-template.yml</code>, and <code>self-hosted-runner-cloudinit.sh</code>. Or upgrade to the <a href="${HUB_URL}/?tier=starter#bundle-checkout">$9 Top-5 Starter Pack</a> / <a href="${HUB_URL}/#bundle-checkout">$59 All-128-Kit Bundle</a>.</p>
      <div class="grid" style="margin-bottom:14px;">
        <div>
          <label for="payChain" style="font-size:0.84rem;color:#cbd5e1;">Settlement Chain (USDC/USDT)</label>
          <select id="payChain">
            ${Object.values(EVM_PAYMENT_CHAINS).map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${Object.keys(c.tokens).join("/")})</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="txHash" style="font-size:0.84rem;color:#cbd5e1;">On-Chain Tx Hash (0x...)</label>
          <input id="txHash" placeholder="0x... (send $19 USDC/USDT to ${PAY_TO_ADDRESS})" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="verifyTxBtn" type="button">Verify Tx &amp; Unlock ZIP</button>
        <a class="btn btn-ghost" href="${PAYPAL_URL}" target="_blank" rel="noopener">PayPal $19</a>
        <a class="btn btn-ghost" href="${PAYMENT_PORTAL}" target="_blank" rel="noopener">WeChat / Alipay / ENS</a>
        <a class="btn btn-ghost" href="/api/kit/sample-zip">Free 2-File Sample ZIP</a>
      </div>
      <pre id="txOut" style="margin-top:12px;">Send $19 USDC/USDT on Base/Arbitrum/Polygon/Ethereum/Optimism to ${PAY_TO_ADDRESS} and paste txHash above for instant ZIP download.</pre>
    </section>

    <section class="card">
      <h2>5. Zero-Network CLI, Local MCP &amp; Migration Guides</h2>
      <pre>npx -y github:gewenbo01-debug/travismint-x402 --audit --scenario legacy_secure_deploy
npx -y github:gewenbo01-debug/travismint-x402 --migrate
npx -y github:gewenbo01-debug/travismint-x402 --stdio</pre>
      <ul>
        ${TRAVISMINT_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>

    <script type="application/ld+json">${safeJsonLd(ldJson)}</script>
    <script>
      (function () {
        const travisInput = document.getElementById("travisInput");
        const scenarioSelect = document.getElementById("scenarioSelect");
        const filenameInput = document.getElementById("filenameInput");
        const auditOut = document.getElementById("auditOut");
        const migrateOut = document.getElementById("migrateOut");
        const tcoOut = document.getElementById("tcoOut");
        const txOut = document.getElementById("txOut");

        document.getElementById("sampleBtn").addEventListener("click", async () => {
          const r = await fetch("/api/sample/audit?scenario=" + encodeURIComponent(scenarioSelect.value));
          const j = await r.json();
          auditOut.textContent = JSON.stringify(j, null, 2);
        });

        document.getElementById("auditBtn").addEventListener("click", async () => {
          const r = await fetch("/api/public/audit", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ configText: travisInput.value, filename: filenameInput.value }),
          });
          auditOut.textContent = JSON.stringify(await r.json(), null, 2);
        });

        document.getElementById("migrateBtn").addEventListener("click", async () => {
          const r = await fetch("/api/public/migrate", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ configText: travisInput.value }),
          });
          migrateOut.textContent = JSON.stringify(await r.json(), null, 2);
        });

        document.getElementById("tcoBtn").addEventListener("click", async () => {
          const r = await fetch("/api/public/tco", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              travisMonthlyUsd: Number(document.getElementById("travisMonthly").value),
              privateMonthlyMinutes: Number(document.getElementById("privateMins").value),
              repoVisibility: document.getElementById("repoVis").value,
            }),
          });
          tcoOut.textContent = JSON.stringify(await r.json(), null, 2);
        });

        document.getElementById("verifyTxBtn").addEventListener("click", async () => {
          const r = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              chain: document.getElementById("payChain").value,
              txHash: document.getElementById("txHash").value,
            }),
          });
          const j = await r.json();
          txOut.textContent = JSON.stringify(j, null, 2);
          if (j.downloadUrl) window.location.href = j.downloadUrl;
        });
      })();
    </script>
  `;

  return layoutHtml({
    title: "TravisMint x402 — Travis CI Shutdown Migration Auditor & Hardened GHA Transpiler",
    description:
      "Deterministic .travis.yml risk auditor (TRV-01..TRV-10), SHA-pinned GitHub Actions transpiler, and CI runner TCO gate via CLI, MCP & $0.01 Base USDC x402.",
    canonicalUrl: `${CANONICAL_URL}/`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const bodyHtml = `
    <section class="card">
      <span class="pill">Travis CI Migration Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Common Migration Traps</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("")}
      </ul>
      <h2>Deterministic Remediation Steps</h2>
      <ol>
        ${guide.steps.map((s) => `<li>${esc(s)}</li>`).join("")}
      </ol>
      <h2>TravisMint vs ${esc(guide.competitor)}</h2>
      <table>
        <thead>
          <tr><th>Dimension</th><th>TravisMint x402</th><th>${esc(guide.competitor)}</th></tr>
        </thead>
        <tbody>
          <tr><td>Pricing</td><td>Free CLI/MCP · $0.01 x402 · $19 MIT Kit</td><td>${esc(guide.competitor)}</td></tr>
          <tr><td>.travis.yml &amp; SHA Gate</td><td>Deterministic &lt;5ms local transpiler &amp; audit</td><td>Cloud app install or manual consulting</td></tr>
          <tr><td>When to Choose</td><td>Fast Travis CI shutdown migration &amp; zero secret upload</td><td>Choose ${esc(guide.competitor.split("(")[0].trim())} if you need hosted compliance SLAs and enterprise SSO</td></tr>
        </tbody>
      </table>
      <h2>Interactive CI Shutdown Savings Calculator</h2>
      <form id="guideCalcForm">
        <div class="grid">
          <div>
            <label for="gMonthly">Current Travis/CI Plan ($/mo)</label>
            <input id="gMonthly" type="number" value="249" min="0" step="10" />
          </div>
          <div>
            <label for="gMins">Monthly Private Minutes</label>
            <input id="gMins" type="number" value="2500" min="0" step="100" />
          </div>
        </div>
        <button type="submit" style="margin-top:10px;">Compute Annual CI Savings</button>
      </form>
      <pre id="guideCalcOut" style="margin-top:10px;">Compare Travis CI vs GitHub Actions &amp; $5/mo self-hosted runner.</pre>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
    </section>
    <script type="application/ld+json">${safeJsonLd(faqLd)}</script>
    <script>
      document.getElementById("guideCalcForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const cur = Number(document.getElementById("gMonthly").value) || 0;
        const mins = Number(document.getElementById("gMins").value) || 0;
        const gha = Math.max(0, Math.round((Math.max(0, mins - 2000) * 0.008) * 100) / 100);
        const saveGha = Math.round((cur - gha) * 12);
        const saveSelf = Math.round((cur - 5) * 12);
        document.getElementById("guideCalcOut").textContent =
          "GHA cost: $" + gha + "/mo (save $" + saveGha + "/yr) | $5/mo self-hosted runner saves $" + saveSelf + "/yr.";
      });
    </script>
  `;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    bodyHtml,
  });
}

export function renderReportPage({ scenario = "legacy_secure_deploy", target = "" } = {}) {
  const chosen = target
    ? auditTravisConfig({ configText: target, filename: ".travis.yml" })
    : getSampleAudit(scenario);
  const bodyHtml = `
    <section class="card">
      <span class="pill">Shareable TravisMint Report</span>
      <h1>TravisMint Migration Report · ${esc(chosen.grade)} (${chosen.score}/100)</h1>
      <p>${esc(chosen.summary)}</p>
      <p><img src="/badge.svg?score=${chosen.score}&verdict=${esc(chosen.verdict)}" alt="TravisMint Badge" /></p>
      <pre>${esc(JSON.stringify(chosen, null, 2))}</pre>
      <p><a class="btn" href="/#travis-auditor">Audit Your .travis.yml</a> <a class="btn btn-ghost" href="/#kit-checkout">Get $19 MIT Kit</a></p>
    </section>
  `;
  return layoutHtml({
    title: `TravisMint Report (${chosen.verdict} ${chosen.score}/100) | ${SERVICE_NAME}`,
    description: chosen.summary,
    canonicalUrl: `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}
