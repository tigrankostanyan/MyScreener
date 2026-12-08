import crypto from 'crypto';

export function hmacSha256Hex(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function hmacSha256Base64(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64');
}

export function hmacSha512Hex(secret: string, payload: string): string {
  return crypto.createHmac('sha512', secret).update(payload).digest('hex');
}

export function bybitSignature(
  secret: string,
  timestamp: number,
  apiKey: string,
  recvWindow: number,
  payload: string
): string {
  return hmacSha256Hex(secret, `${timestamp}${apiKey}${recvWindow}${payload}`);
}

export function okxSignature(
  secret: string,
  isoTimestamp: string,
  method: string,
  requestPath: string,
  body: string
): string {
  return hmacSha256Base64(secret, `${isoTimestamp}${method.toUpperCase()}${requestPath}${body}`);
}

export function sha512Hex(payload: string): string {
  return crypto.createHash('sha512').update(payload).digest('hex');
}

export function gateSignature(
  secret: string,
  method: string,
  path: string,
  query: string,
  body: string,
  timestamp: string
): string {
  const signString = `${method.toUpperCase()}\n${path}\n${query}\n${sha512Hex(body)}\n${timestamp}`;
  return hmacSha512Hex(secret, signString);
}

export function kucoinSignature(
  secret: string,
  timestamp: string,
  method: string,
  requestPath: string,
  body: string
): string {
  return hmacSha256Base64(secret, `${timestamp}${method.toUpperCase()}${requestPath}${body}`);
}

export function kucoinPassphrase(secret: string, passphrase: string): string {
  return hmacSha256Base64(secret, passphrase);
}

export function bitgetSignature(
  secret: string,
  timestamp: string,
  method: string,
  requestPath: string,
  body: string
): string {
  return hmacSha256Base64(secret, `${timestamp}${method.toUpperCase()}${requestPath}${body}`);
}

export function nowMs(): number {
  return Date.now();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function apiError(message: string, code?: string | number): Error {
  const error: any = new Error(message);
  if (code !== undefined) error.code = code;
  return error;
}
