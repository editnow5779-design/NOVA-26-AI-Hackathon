/**
 * Pure-JS IPv4 CIDR matching helper (zero external dependencies).
 */
export function ipv4ToInt(ip) {
  if (!ip || typeof ip !== 'string') return null;
  const clean = ip.trim().replace(/^::ffff:/, '');
  const parts = clean.split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const oct = Number(part);
    if (oct < 0 || oct > 255) return null;
    num = (num << 8) + oct;
  }
  return num >>> 0;
}

export function isIpInCidr(ip, cidr) {
  const ipInt = ipv4ToInt(ip);
  if (ipInt === null || !cidr || typeof cidr !== 'string') return false;
  const [range, bitsStr] = cidr.trim().split('/');
  const rangeInt = ipv4ToInt(range);
  if (rangeInt === null) return false;
  const bits = bitsStr === undefined ? 32 : Number(bitsStr);
  if (Number.isNaN(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (~((1 << (32 - bits)) - 1)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}
