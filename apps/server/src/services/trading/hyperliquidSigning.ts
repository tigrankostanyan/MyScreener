import { encode } from '@msgpack/msgpack';
import { Signature, SigningKey, TypedDataEncoder, computeAddress, concat, getBytes, keccak256 } from 'ethers';

const HL_DOMAIN = {
  name: 'Exchange',
  version: '1',
  chainId: 1337,
  verifyingContract: '0x0000000000000000000000000000000000000000',
};

const AGENT_TYPES = {
  Agent: [
    { name: 'source', type: 'string' },
    { name: 'connectionId', type: 'bytes32' },
  ],
};

export interface HyperliquidSignature {
  r: string;
  s: string;
  v: number;
}

function uint64ToBytes(value: number): Uint8Array {
  const out = new Uint8Array(8);
  let n = BigInt(value);
  for (let i = 7; i >= 0; i--) {
    out[i] = Number(n & 0xffn);
    n >>= 8n;
  }
  return out;
}

export function hyperliquidActionHash(action: unknown, nonce: number, vaultAddress?: string | null): string {
  const parts: Uint8Array[] = [encode(action), uint64ToBytes(nonce)];
  if (!vaultAddress) {
    parts.push(new Uint8Array([0]));
  } else {
    parts.push(new Uint8Array([1]));
    parts.push(getBytes(vaultAddress));
  }
  return keccak256(concat(parts));
}

export function hyperliquidL1Digest(action: unknown, nonce: number, isMainnet: boolean, vaultAddress?: string | null): string {
  const actionHash = hyperliquidActionHash(action, nonce, vaultAddress);
  const phantomAgent = { source: isMainnet ? 'a' : 'b', connectionId: actionHash };
  return TypedDataEncoder.hash(HL_DOMAIN, AGENT_TYPES, phantomAgent);
}

export function signHyperliquidL1Action(
  privateKey: string,
  action: unknown,
  nonce: number,
  isMainnet: boolean,
  vaultAddress?: string | null
): HyperliquidSignature {
  const digest = hyperliquidL1Digest(action, nonce, isMainnet, vaultAddress);
  const signature: Signature = new SigningKey(privateKey).sign(digest);

  return { r: signature.r, s: signature.s, v: signature.v };
}

export function normalizePrivateKey(privateKey: string): string {
  const key = privateKey.trim();
  return key.startsWith('0x') ? key : `0x${key}`;
}

export function agentAddressFromPrivateKey(privateKey: string): string {
  return computeAddress(new SigningKey(normalizePrivateKey(privateKey)).publicKey);
}

export function floatToWire(x: number): string {
  if (!Number.isFinite(x)) {
    throw new Error(`float_to_wire: value is not finite (${x})`);
  }
  let rounded = x.toFixed(8);
  if (Math.abs(parseFloat(rounded) - x) >= 1e-12) {
    throw new Error(`float_to_wire causes rounding (${x})`);
  }
  if (rounded.startsWith('-') && parseFloat(rounded) === 0) {
    rounded = '0';
  }
  if (rounded.includes('.')) {
    rounded = rounded.replace(/0+$/, '').replace(/\.$/, '');
  }
  return rounded === '-0' ? '0' : rounded;
}

export function roundToDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, Math.max(0, decimals));
  return Math.round(value * factor) / factor;
}

export function formatHyperliquidPrice(price: number, isSpot = false): string {
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Invalid Hyperliquid price (${price})`);
  }
  const maxDecimals = isSpot ? 8 : 6;
  const magnitude = Math.floor(Math.log10(Math.abs(price)));
  const decimalsForFiveSigFigs = Math.max(0, 4 - magnitude);
  const decimals = Math.min(decimalsForFiveSigFigs, maxDecimals);
  return floatToWire(roundToDecimals(price, decimals));
}
