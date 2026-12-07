import type { LookupAddress } from 'node:dns';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const PRIVATE_HOSTNAME_RE = /^(localhost|.*\.localhost|.*\.local|.*\.internal)$/i;

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8 ("this" network)
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
  if (a >= 224) return true; // multicast & reserved (224.0.0.0/4+)
  return false;
}

function parseMappedIpv4(lowerHexIp: string): string | null {
  const idx = lowerHexIp.lastIndexOf(':');
  if (idx === -1) return null;
  const tail = lowerHexIp.slice(idx + 1);
  if (isIP(tail) === 4) return tail;

  // Handle Node URL-normalized IPv4-mapped IPv6 like ::ffff:7f00:1
  const match = lowerHexIp.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (!match) return null;
  const hi = Number.parseInt(match[1], 16);
  const lo = Number.parseInt(match[2], 16);
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp
    .replace(/^\[|\]$/g, '')
    .split('%')[0]
    .toLowerCase();
  const version = isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version !== 6) return true;

  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // fc00::/7 ULA
  if (/^fe[89ab]/.test(ip)) return true; // fe80::/10 link-local
  if (ip.startsWith('ff')) return true; // ff00::/8 multicast

  const mappedV4 = parseMappedIpv4(ip);
  if (mappedV4) return isPrivateIpv4(mappedV4);

  return false;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;

    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (!host || PRIVATE_HOSTNAME_RE.test(host)) return false;

    if (isIP(host) !== 0) {
      return !isPrivateOrReservedIp(host);
    }
    return true;
  } catch {
    return false;
  }
}

export type LookupAllFn = (hostname: string, options: { all: true }) => Promise<LookupAddress[]>;

/**
 * Validates URL syntax and resolves DNS to ensure no target address is private or reserved.
 */
export async function assertSafeResolvedUrl(
  raw: string,
  lookupFn: LookupAllFn = lookup,
): Promise<void> {
  if (!isSafeHttpUrl(raw)) {
    throw new Error('Blocked unsafe or non-HTTP(S) URL');
  }
  const host = new URL(raw).hostname.replace(/^\[|\]$/g, '');
  if (isIP(host) !== 0) return;

  const addresses = await lookupFn(host, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateOrReservedIp(a.address))) {
    throw new Error('Blocked URL resolving to private or reserved IP address');
  }
}
