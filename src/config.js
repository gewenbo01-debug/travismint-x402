export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/travismint-x402";
export const SERVICE_NAME = "TravisMint x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://travismint.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/travismint-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/travismint-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/travismint-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payapi.network";

export const TRAVISMINT_SIGNING_SECRET =
  process.env.TRAVISMINT_SIGNING_SECRET || "travismint-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  auditUsd: 0.01,
  auditAtomic: "10000",
  migrateUsd: 0.01,
  migrateAtomic: "10000",
  tcoUsd: 0.01,
  tcoAtomic: "10000",
  fixturesUsd: 0.01,
  fixturesAtomic: "10000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { id: "legacy_secure_deploy", label: "Legacy .travis.yml (Encrypted secure: vars, trusty dist, unpinned curl|bash)" },
  { id: "unpinned_gha_migration", label: "Rushed GitHub Actions Migration (Mutable @v4 tags, write-all permissions, no concurrency)" },
  { id: "hardened_gha_workflow", label: "Hardened Target CI Workflow (SHA-pinned actions, contents: read, cancel-in-progress)" },
];

export const TRAVISMINT_GUIDES = [
  {
    slug: "travis-ci-shutdown-migration-checklist-2027",
    title: "Travis CI Shutdown Migration Checklist Before July 2027",
    description:
      "Deterministic .travis.yml audit and migration checklist covering encrypted secure: variables, EOL dist images, and SHA-pinned GitHub Actions.",
    competitor: "CircleCI / Managed CI Suites ($150–$249/mo per team)",
    summary:
      "With Travis CI shutting down by July 2027, rushed copy-paste migrations leave encrypted secure: variables broken, expose NPM/AWS release secrets, or copy mutable @v4 action tags into production workflows.",
    pitfalls: [
      "Copying Travis encrypted `secure:` strings into GitHub Actions env blocks where they fail silently or leak debug logs.",
      "Blindly translating `dist: trusty`/`xenial` and `sudo: required` without updating Node, Python, or Go runtime baselines.",
      "Running `curl ... | bash` in `before_install` or `before_deploy` without checksum verification or least-privilege tokens.",
      "Skipping `permissions: contents: read` and commit-SHA pinning on third-party GitHub Actions after migrating.",
    ],
    steps: [
      "Inventory every `secure:` blob, `before_deploy` hook, and `addons.apt` PPA in `.travis.yml` before deleting Travis config.",
      "Generate a deterministic `.github/workflows/ci.yml` with explicit `permissions: contents: read`, `concurrency` cancellation, and `timeout-minutes`.",
      "Pin every action (`actions/checkout`, `actions/setup-node`) to a 40-char commit SHA and rotate all migrated deploy tokens.",
    ],
    faqs: [
      {
        q: "Can GitHub Actions decrypt Travis CI secure: strings?",
        a: "No. Travis CI `secure:` strings are encrypted with a Travis-managed per-repo RSA key. You must re-inventory and store them in GitHub Actions Encrypted Secrets or OIDC.",
      },
      {
        q: "Why pin GitHub Actions to a 40-char commit SHA during migration?",
        a: "Mutable tags like `@v4` can be repointed after a tag compromise. Pinning to an immutable 40-char SHA prevents silent supply-chain injection.",
      },
      {
        q: "Does TravisMint upload my .travis.yml or secrets to a third-party server?",
        a: "No. The CLI (`--scan-dir`), local `--stdio` MCP, and browser engine run deterministically with zero external network uploads.",
      },
      {
        q: "What languages and CI matrices does the transpiler handle?",
        a: "It supports Node.js, Python, Go, Rust, and generic Docker/service matrices including `cache:`, `services:`, `branches:`, and multi-version `matrix` targets.",
      },
      {
        q: "How much can a small team save vs managed CI SaaS?",
        a: "Moving off a $69–$249/mo Travis CI or CircleCI tier to GitHub Actions (free public / $0.008/min private) or a $5/mo self-hosted runner saves $768–$2,928 per year.",
      },
    ],
  },
  {
    slug: "travis-secure-env-variables-secret-rotation-guide",
    title: "Migrating Travis CI Encrypted Secure Env Variables Without Leaks",
    description:
      "How to inventory encrypted Travis CI secure: keys, avoid echo/log leaks in deploy stages, and replace static PATs with OIDC.",
    competitor: "Doppler / Hosted CI Secrets Add-ons ($99–$300/mo)",
    summary:
      "Most broken `.travis.yml` migrations fail on `env.global.secure` or `deploy.api_key.secure` blobs that developers forgot existed until the first release tag.",
    pitfalls: [
      "Assuming `secure:` lines inside `.travis.yml` still evaluate on GitHub Actions or Forgejo runners.",
      "Replacing `secure:` keys with unmasked `echo` steps or `pull_request_target` workflows that expose secrets to fork PRs.",
      "Leaving `NPM_TOKEN` or `PYPI_API_TOKEN` static instead of switching to Trusted Publishing (OIDC).",
    ],
    steps: [
      "Scan every `.travis.yml` for `secure:` entries and `deploy:` stanzas to build a mandatory secret rotation ledger.",
      "Gate release workflows behind `if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')` with `environment: release`.",
      "Migrate npm/PyPI publishing to OIDC `id-token: write` scoped strictly to the release job, never the PR test job.",
    ],
    faqs: [
      {
        q: "How do I know which variables were hidden inside a Travis secure: blob?",
        a: "Check your Travis build history logs for masked `Setting environment variables from .travis.yml` lines or audit `script`/`deploy` references to `$VAR_NAME`.",
      },
      {
        q: "Why avoid `pull_request_target` when migrating Travis PR builds?",
        a: "`pull_request_target` runs in the base repo context with secret access and can expose tokens if fork code is checked out.",
      },
      {
        q: "Does TravisMint detect `deploy:` provider blocks automatically?",
        a: "Yes. Rule TRV-03 flags `deploy:` stanzas, `skip_cleanup: false`, and inline token patterns across `.travis.yml`.",
      },
      {
        q: "Can I use Forgejo or Woodpecker CI instead of GitHub Actions?",
        a: "Yes. The generated secret inventory and hardened YAML structure map cleanly to Forgejo Actions and Woodpecker pipelines.",
      },
      {
        q: "Is there a one-command offline repo scanner?",
        a: "Run `npx -y github:gewenbo01-debug/travismint-x402 --scan-dir .` to audit `.travis.yml` and `.github/workflows/*.yml` locally.",
      },
    ],
  },
  {
    slug: "pin-github-actions-sha-after-travis-migration",
    title: "Pinning GitHub Actions to Commit SHAs After Travis Migration",
    description:
      "Stop supply-chain compromises in newly migrated CI workflows by enforcing 40-char SHA pins and least-privilege GITHUB_TOKEN scopes.",
    competitor: "StepSecurity / Enterprise CI Posture SaaS ($299+/mo)",
    summary:
      "Converting `.travis.yml` using generic converters yields workflows full of `@v3`/`@v4` mutable tags and default read-write `GITHUB_TOKEN` permissions.",
    pitfalls: [
      "Copying `uses: actions/checkout@v4` without a 40-character commit SHA pin.",
      "Omitting top-level `permissions: contents: read`, leaving workflows vulnerable to token escalation.",
      "Skipping `timeout-minutes` on matrix jobs so hung integration tests burn 6 hours of runner quota.",
    ],
    steps: [
      "Set top-level `permissions: contents: read` on every migrated workflow file.",
      "Pin all third-party `uses:` references to exact 40-char commit SHAs with version comments.",
      "Enforce `ci-sha-pin-gate.mjs` in pre-commit or CI to fail any unpinned action PR.",
    ],
    faqs: [
      {
        q: "Does Dependabot still update SHA-pinned GitHub Actions?",
        a: "Yes. Adding a trailing version comment like `# v4.2.2` lets Dependabot or Renovate open automated SHA-bump PRs.",
      },
      {
        q: "What permissions should a standard CI test job have?",
        a: "Only `contents: read`. Release or artifact jobs should declare elevated permissions only at the job level.",
      },
      {
        q: "Why does TravisMint enforce `concurrency: cancel-in-progress: true`?",
        a: "Canceling superseded PR runs cuts wasted CI minutes by 30-55% on active branches.",
      },
      {
        q: "How fast does `TRV-09` scan a workflows directory?",
        a: "Under 5ms in pure Node.js with zero external dependencies or network lookups.",
      },
      {
        q: "Can AI coding agents call this check via MCP?",
        a: "Yes. Connect `https://travismint.psyverse.fun/mcp` or `--stdio` to run `audit_travis_config` and `migrate_travis_to_gha`.",
      },
    ],
  },
  {
    slug: "travis-ci-to-self-hosted-runner-tco-calculator",
    title: "Travis CI vs GitHub Actions vs $5 Self-Hosted Runner TCO",
    description:
      "Calculate real monthly CI runner savings when migrating off $69-$249/mo Travis CI plans to GitHub Actions or self-hosted runners.",
    competitor: "Travis CI / CircleCI Paid Tiers ($69–$249+/mo)",
    summary:
      "Teams staying on legacy paid CI plans overpay for slow shared VMs; migrating `.travis.yml` matrices with concurrency cancel and caching cuts build costs by 70-95%.",
    pitfalls: [
      "Migrating an unpruned `os` x `language` x `env` cartesian matrix 1:1 without `fail-fast` or `concurrency`.",
      "Ignoring dependency caching (`npm`, `pip`, `cargo`, `go`), paying twice for cold installs on every commit.",
      "Paying $249/mo for managed CI minutes when public repos are free on GitHub Actions or private repos fit a $5/mo runner.",
    ],
    steps: [
      "Measure monthly build minutes and matrix fan-out factor in your current `.travis.yml`.",
      "Enable `concurrency: cancel-in-progress: true` and native language caching during migration.",
      "Route heavy private builds to a locked-down $5-$12/mo Hetzner or Oracle self-hosted runner with ephemeral cleanup.",
    ],
    faqs: [
      {
        q: "Is GitHub Actions really free for open-source repositories?",
        a: "Yes. Standard GitHub-hosted runners are free for public open-source repositories, making OSS Travis migration an immediate 100% bill drop.",
      },
      {
        q: "When should I keep a managed SaaS CI instead of self-hosting?",
        a: "Choose CircleCI or managed Enterprise CI if you need SOC2-attested ephemeral macOS fleets, dedicated compliance SLAs, and zero VM maintenance.",
      },
      {
        q: "How much does `concurrency` save on active PR branches?",
        a: "Typical repos save 30-55% of runner minutes by canceling queued runs whenever a new commit pushes to the same PR.",
      },
      {
        q: "Does the $19 kit include a self-hosted runner setup script?",
        a: "Yes. `self-hosted-runner-cloudinit.sh` provides a hardened ephemeral Docker/systemd runner bootstrap.",
      },
      {
        q: "Can agents verify TCO programmatically?",
        a: "Yes, call `POST /api/travis/tco` ($0.01 Base USDC) or the `calculate_ci_migration_tco` MCP tool.",
      },
    ],
  },
  {
    slug: "prevent-matrix-explosion-and-zombie-builds-in-ci",
    title: "Preventing Matrix Explosion and Zombie Builds After Travis Migration",
    description:
      "Stop 5x CI minute bills and hung runner loops when porting `.travis.yml` build matrices and `services:` blocks.",
    competitor: "Buildkite / Enterprise CI Observability ($200+/mo)",
    summary:
      "A 4-version × 3-OS Travis matrix with unpinned Docker services and missing `timeout-minutes` turns a $0 public or $20 private workflow into a quota-exhausting bottleneck.",
    pitfalls: [
      "Porting every EOL `node_js` or `python` version in `.travis.yml` into `strategy.matrix` indefinitely.",
      "Running `services: docker` or `postgres` without pinned image digests/tags or readiness healthchecks.",
      "Omitting `timeout-minutes` so deadlocked integration tests wait 360 minutes per job.",
    ],
    steps: [
      "Trim matrix targets to actively supported LTS runtimes and enable `fail-fast: true` on non-release branches.",
      "Pin `services:` images (`postgres:16-alpine`, `redis:7-alpine`) with explicit healthcheck options.",
      "Enforce `timeout-minutes: 20` on every migrated job and block `|| true` silent bypasses.",
    ],
    faqs: [
      {
        q: "What is GitHub Actions default job timeout if omitted?",
        a: "360 minutes (6 hours). A single hung test or network stall can burn 6 hours of runner allocation unless `timeout-minutes` is set.",
      },
      {
        q: "How does TravisMint convert `services: postgres`?",
        a: "It emits pinned `services:` containers (`postgres:16-alpine` / `redis:7-alpine`) with `pg_isready` / `redis-cli ping` healthcheck options.",
      },
      {
        q: "Why does rule TRV-07 flag `|| true` and `allow_failures`?",
        a: "Silent error masking lets broken tests or security linters merge green while hiding real regressions.",
      },
      {
        q: "Can I preview the transpiled YAML before buying the kit?",
        a: "Yes. Both the interactive browser transpiler and `GET /api/sample/migrate` work free with zero login.",
      },
      {
        q: "What is included in the $59 All-128-Kit Bundle?",
        a: "All 128 zero-dependency MIT security, FinOps, and CI hardening kits in one ZIP ($2,632 standalone value).",
      },
    ],
  },
];
