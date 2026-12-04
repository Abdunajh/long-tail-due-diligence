// Direct Solana JSON-RPC read-only checks.
// getAccountInfo on the mint account tells us — straight from chain state,
// not from any indexer — whether mint/freeze authority is still active.
import { fetchJson } from './http.js';

const API = 'Solana JSON-RPC (mainnet-beta)';
const SPL_TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

// Base58 alphabet for encoding authority pubkeys out of raw account bytes.
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function base58Encode(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  if (zeros === bytes.length) return '1'.repeat(bytes.length);
  const digits = [0];
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = '1'.repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i--) out += B58[digits[i]];
  return out;
}

/**
 * Parse an SPL mint account (82 bytes):
 *   0..4   mint_authority COption tag (0 = None, 1 = Some)
 *   4..36  mint_authority pubkey (when tag = 1)
 *   36..44 supply (u64 LE)
 *   44     decimals
 *   45     is_initialized
 *   46..50 freeze_authority COption tag
 *   50..82 freeze_authority pubkey (when tag = 1)
 */
export function parseMintAccount(base64Data) {
  const buf = Buffer.from(base64Data, 'base64');
  if (buf.length < 82) {
    throw new Error(`Mint account data too short (${buf.length} bytes, expected >= 82)`);
  }
  const readAuthority = (tagOffset, keyOffset) => {
    const tag = buf.readUInt32LE(tagOffset);
    if (tag === 0) return null;
    return base58Encode(buf.subarray(keyOffset, keyOffset + 32));
  };
  return {
    mintAuthority: readAuthority(0, 4),
    supplyRaw: buf.readBigUInt64LE(36).toString(),
    decimals: buf[44],
    isInitialized: buf[45] === 1,
    freezeAuthority: readAuthority(46, 50),
  };
}

/**
 * Fetch and parse the mint account for a token address.
 * Returns { mint, ownerProgram, source } or throws ApiError.
 */
export async function getMintState(address) {
  const rpcUrl = process.env.SOLANA_RPC_URL?.trim() || 'https://api.mainnet-beta.solana.com';
  const { data, source } = await fetchJson(rpcUrl, {
    api: API,
    method: 'POST',
    body: {
      jsonrpc: '2.0',
      id: 1,
      method: 'getAccountInfo',
      params: [address, { encoding: 'base64' }],
    },
  });
  if (data.error) {
    throw new Error(`Solana RPC error: ${data.error.message ?? JSON.stringify(data.error)}`);
  }
  const value = data.result?.value;
  if (!value) {
    throw new Error(`Mint account ${address} not found on Solana mainnet`);
  }
  const ownerProgram =
    value.owner === SPL_TOKEN_PROGRAM
      ? 'SPL Token'
      : value.owner === TOKEN_2022_PROGRAM
        ? 'Token-2022'
        : value.owner;
  return {
    mint: parseMintAccount(value.data[0]),
    ownerProgram,
    slot: data.result.context?.slot ?? null,
    source: { ...source, url: `${rpcUrl} (getAccountInfo ${address})` },
  };
}
