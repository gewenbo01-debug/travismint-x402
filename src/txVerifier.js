import crypto from "node:crypto";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS, PRICING, TRAVISMINT_SIGNING_SECRET } from "./config.js";
import { KIT_FILES } from "./kitFiles.js";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBuffer(files = KIT_FILES, rootDir = "travismint-migration-kit/") {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(`${rootDir}${file.name}`, "utf8");
    const dataBuf = Buffer.from(file.content, "utf8");
    const crc = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x5421, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, dataBuf);
    centralParts.push(central);
    offset += local.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

export function buildSampleZipBuffer() {
  return buildZipBuffer(KIT_FILES.slice(0, 2), "travismint-sample-kit/");
}

export function getKitManifest() {
  return {
    product: "TravisMint CI Migration & Hardening Kit",
    priceUsd: PRICING.kitUsd,
    license: "MIT",
    filesCount: KIT_FILES.length,
    files: KIT_FILES.map((f) => ({ name: f.name, description: f.description, bytes: Buffer.byteLength(f.content) })),
  };
}

export function signKitToken({ txHash, chain, symbol, amountUsd }) {
  const payload = Buffer.from(
    JSON.stringify({ txHash, chain, symbol, amountUsd, iat: Math.floor(Date.now() / 1000) }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", TRAVISMINT_SIGNING_SECRET).update(payload).digest("base64url");
  return `TRAVISMINT-PRO.${payload}.${sig}`;
}

export function verifyKitToken(token) {
  if (!token || typeof token !== "string") return { valid: false, reason: "Missing token" };
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "TRAVISMINT-PRO") return { valid: false, reason: "Invalid token prefix" };
  const [, payload, sig] = parts;
  const expected = crypto.createHmac("sha256", TRAVISMINT_SIGNING_SECRET).update(payload).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return { valid: false, reason: "Invalid token signature" };
  }
  try {
    return { valid: true, payload: JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) };
  } catch {
    return { valid: false, reason: "Corrupted token payload" };
  }
}

export function evaluateTransferReceipt(receipt, chainSpec, minUsd = PRICING.kitUsd) {
  if (!receipt || receipt.status !== "0x1") return { verified: false, reason: "Transaction failed or not confirmed" };
  const expectedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
  const tokenByAddr = Object.fromEntries(Object.entries(chainSpec.tokens).map(([sym, addr]) => [addr.toLowerCase(), sym]));

  for (const log of receipt.logs || []) {
    const addr = String(log.address || "").toLowerCase();
    const sym = tokenByAddr[addr];
    if (!sym) continue;
    const topics = log.topics || [];
    if (String(topics[0] || "").toLowerCase() !== TRANSFER_TOPIC) continue;
    if (String(topics[2] || "").toLowerCase() !== expectedTo) continue;
    const amountRaw = BigInt(log.data || "0x0");
    const amountUsd = Number(amountRaw) / 10 ** chainSpec.decimals;
    if (amountUsd >= minUsd - 0.01) {
      return { verified: true, symbol: sym, amountUsd };
    }
  }
  return { verified: false, reason: `No >= $${minUsd} USDC/USDT transfer to ${PAY_TO_ADDRESS} found in logs` };
}

export async function verifyOnChainStablecoinOrder({ chain = "base", txHash, fetchFn = globalThis.fetch }) {
  const chainSpec = EVM_PAYMENT_CHAINS[String(chain).toLowerCase()];
  if (!chainSpec) return { verified: false, reason: `Unsupported chain: ${chain}` };
  if (!/^0x[a-fA-F0-9]{64}$/.test(String(txHash || "").trim())) {
    return { verified: false, reason: "Invalid txHash format (expected 0x + 64 hex chars)" };
  }

  const rpcRes = await fetchFn(chainSpec.rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [txHash.trim()] }),
  });
  const rpcJson = await rpcRes.json().catch(() => ({}));
  const check = evaluateTransferReceipt(rpcJson?.result, chainSpec, PRICING.kitUsd);
  if (!check.verified) return check;
  const token = signKitToken({ txHash: txHash.trim(), chain: chainSpec.id, symbol: check.symbol, amountUsd: check.amountUsd });
  return {
    verified: true,
    chain: chainSpec.id,
    symbol: check.symbol,
    amountUsd: check.amountUsd,
    token,
    downloadUrl: `/api/kit/download?token=${encodeURIComponent(token)}`,
  };
}
