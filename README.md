# TravisMint x402 · Travis CI Shutdown Migration & Hardened CI Gate

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-travismint-x402-c1dc1348/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-travismint-x402-c1dc1348)

> Deterministic `.travis.yml` risk auditor (`TRV-01..TRV-10`), SHA-pinned GitHub Actions transpiler, and CI runner TCO gate — available as a zero-network CLI, local `stdio` MCP, Streamable HTTP `/mcp`, `$0.01` Base USDC x402 API, and `$19` MIT Migration Kit.

## Links
- **Live App:** https://travismint.psyverse.fun
- **MCP Endpoint:** https://travismint.psyverse.fun/mcp
- **x402 Catalog:** https://travismint.psyverse.fun/.well-known/x402.json
- **Bundle Hub:** https://sovereign-ai.psyverse.fun
- **Sovereign Payment:** https://psyverse.fun/payment

## Quick CLI Usage (Zero Network)
```bash
npx -y github:gewenbo01-debug/travismint-x402 --audit --scenario legacy_secure_deploy
npx -y github:gewenbo01-debug/travismint-x402 --migrate
npx -y github:gewenbo01-debug/travismint-x402 --scan-dir .
npx -y github:gewenbo01-debug/travismint-x402 --tco --monthly 249
npx -y github:gewenbo01-debug/travismint-x402 --stdio
```
