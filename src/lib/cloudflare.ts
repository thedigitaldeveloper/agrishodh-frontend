/**
 * Cloudflare-only origin.
 *
 * DNS sends visitors through Cloudflare, but the server's own IP still answers
 * on 443, so anyone who knows it could skip the CDN and its cache and hit Node
 * directly. nginx sets X-Real-IP to the connecting address ($remote_addr),
 * overwriting whatever a client sent, so it is a trustworthy record of who
 * actually opened the connection: a Cloudflare edge, or someone going around it.
 *
 * Enforced only when CLOUDFLARE_ONLY=true, so switching Cloudflare's proxy off
 * (grey cloud) is a matter of unsetting that first rather than a site-wide 403.
 *
 * Ranges from https://www.cloudflare.com/ips (checked 2026-11-21). Cloudflare
 * changes them rarely and announces it; an edge outside this list would be
 * refused, so re-check the page if the site ever starts returning 403s.
 */

const CLOUDFLARE_V4 = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
];

const CLOUDFLARE_V6 = [
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function parseV4(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value;
}

function parseV6(ip: string): bigint | null {
  if (!ip.includes(':')) return null;
  const halves = ip.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill('0'), ...tail];
  let value = BigInt(0);
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    value = (value << BigInt(16)) | BigInt(parseInt(group, 16));
  }
  return value;
}

const V4_RANGES = CLOUDFLARE_V4.map((cidr) => {
  const [net, bits] = cidr.split('/');
  return { net: parseV4(net)!, shift: 32 - Number(bits) };
});

const V6_RANGES = CLOUDFLARE_V6.map((cidr) => {
  const [net, bits] = cidr.split('/');
  return { net: parseV6(net)!, shift: BigInt(128 - Number(bits)) };
});

export function isCloudflareIp(raw: string): boolean {
  const ip = raw.trim().replace(/^\[|\]$/g, '').toLowerCase();
  const v4 = parseV4(ip.startsWith('::ffff:') ? ip.slice(7) : ip);
  if (v4 !== null) {
    // Division rather than >>>: JS shift counts wrap at 32.
    return V4_RANGES.some(({ net, shift }) => Math.floor(v4 / 2 ** shift) === Math.floor(net / 2 ** shift));
  }
  const v6 = parseV6(ip);
  if (v6 === null) return false;
  return V6_RANGES.some(({ net, shift }) => v6 >> shift === net >> shift);
}

/**
 * Whether a request may be served, given the X-Real-IP nginx attached.
 *
 * No header at all means the request did not come through nginx — the app port
 * listens on 127.0.0.1 only, so that is a process on this machine (the deploy
 * script's checks, the CMS webhook). Loopback is allowed for the same reason.
 */
export function isAllowedOrigin(realIp: string | null | undefined): boolean {
  if (!realIp) return true;
  const ip = realIp.trim();
  return LOOPBACK.has(ip) || isCloudflareIp(ip);
}

export const CLOUDFLARE_ONLY = process.env.CLOUDFLARE_ONLY === 'true';
