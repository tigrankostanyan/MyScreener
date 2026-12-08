export function trustProxy(): string[] {
  if (process.env.NODE_ENV === 'production') {
    return ['loopback', 'linklocal', 'uniquelocal'];
  }
  return ['loopback'];
}

const PRIVATE_RANGES = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
  /^192\.168\./,
  /^::1$/,
  /^::ffff:127\./i,
  /^::ffff:10\./i,
  /^::ffff:192\.168\./i,
  /^fc00:/i,
  /^fe80:/i,
];

export function isPrivateIP(ip: string): boolean {
  if (!ip) return true;
  return PRIVATE_RANGES.some((range) => range.test(ip));
}
