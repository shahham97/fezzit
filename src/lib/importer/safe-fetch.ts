import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import type { LookupFunction } from "node:net";

/**
 * SSRF-hardened HTTP(S) GET for server-side metadata retrieval.
 *  - http/https only, default ports only (80/443)
 *  - every DNS answer is validated; the validated address is pinned for the connection
 *    (prevents DNS-rebinding between check and connect)
 *  - private, loopback, link-local, CGNAT, multicast, reserved and metadata ranges are blocked
 *  - redirects are followed manually (max 4) and each hop is re-validated
 *  - hard timeout and response-size cap
 */

export class SafeFetchError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
  }
}

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, o) => (acc << 8) + Number(o), 0) >>> 0;
}

const BLOCKED_V4: Array<[string, number]> = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];

function isBlockedV4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return BLOCKED_V4.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (ipv4ToInt(base) & mask);
  });
}

function isBlockedV6(ipRaw: string): boolean {
  const ip = ipRaw.toLowerCase().split("%")[0];
  if (ip === "::" || ip === "::1") return true;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedV4(mapped[1]);
  if (/^::ffff:/.test(ip)) return true; // hex-form mapped addresses: refuse
  if (/^(fc|fd)/.test(ip)) return true; // unique local
  if (/^fe[89ab]/.test(ip)) return true; // link-local
  if (/^ff/.test(ip)) return true; // multicast
  if (/^2001:db8/.test(ip)) return true; // documentation
  if (/^(64:ff9b|2002):/.test(ip)) return true; // NAT64 / 6to4 can embed internal v4
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isBlockedV4(ip);
  if (family === 6) return isBlockedV6(ip);
  return true;
}

export function assertSafeUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new SafeFetchError("That doesn't look like a valid URL.", "INVALID_URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new SafeFetchError("Only http and https URLs are allowed.", "PROTOCOL");
  }
  if (url.username || url.password) throw new SafeFetchError("URLs with credentials are not allowed.", "CREDENTIALS");
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new SafeFetchError("Only standard ports (80/443) are allowed.", "PORT");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && isBlockedIp(host)) throw new SafeFetchError("Private or internal addresses are blocked.", "BLOCKED_IP");
  if (/^(localhost|.*\.localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i.test(host)) {
    throw new SafeFetchError("Internal hostnames are blocked.", "BLOCKED_HOST");
  }
  if (!host.includes(".") && !net.isIP(host)) throw new SafeFetchError("Please enter a public domain.", "BLOCKED_HOST");
  return url;
}

const safeLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = Array.isArray(addresses) ? addresses : [];
    if (list.length === 0) return callback(new SafeFetchError("Host did not resolve.", "DNS"), "", 4);
    const bad = list.find((a) => isBlockedIp(a.address));
    if (bad) return callback(new SafeFetchError("Host resolves to a private or internal address.", "BLOCKED_IP"), "", 4);
    const wantAll = typeof options === "object" && options !== null && "all" in options && options.all;
    if (wantAll) {
      (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    } else {
      callback(null, list[0].address, list[0].family);
    }
  });
};

export type SafeResponse = {
  url: string; // final URL after redirects
  status: number;
  contentType: string;
  body: Buffer;
};

const USER_AGENT = "Mozilla/5.0 (compatible; HammadSaifTechImporter/1.0; +https://hammadsaif.tech)";

function requestOnce(url: URL, opts: { timeoutMs: number; maxBytes: number; accept: string }) {
  return new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        timeout: opts.timeoutMs,
        headers: {
          "user-agent": USER_AGENT,
          accept: opts.accept,
          "accept-language": "en",
          "accept-encoding": "identity",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({ status, headers: res.headers, body: Buffer.alloc(0) });
          return;
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > opts.maxBytes) {
          res.destroy();
          reject(new SafeFetchError("Response is too large.", "TOO_LARGE"));
          return;
        }
        const chunks: Buffer[] = [];
        let total = 0;
        res.on("data", (chunk: Buffer) => {
          total += chunk.length;
          if (total > opts.maxBytes) {
            // Keep what we have (enough for <head> parsing) and stop reading.
            chunks.push(chunk.subarray(0, Math.max(0, chunk.length - (total - opts.maxBytes))));
            res.destroy();
            resolve({ status, headers: res.headers, body: Buffer.concat(chunks) });
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks) }));
        res.on("error", reject);
      },
    );
    const hardTimer = setTimeout(() => req.destroy(new SafeFetchError("The website took too long to respond.", "TIMEOUT")), opts.timeoutMs + 2000);
    req.on("timeout", () => req.destroy(new SafeFetchError("The website took too long to respond.", "TIMEOUT")));
    req.on("error", (e) => {
      clearTimeout(hardTimer);
      reject(e instanceof SafeFetchError ? e : new SafeFetchError(`Could not connect: ${e.message}`, "NETWORK"));
    });
    req.on("close", () => clearTimeout(hardTimer));
    req.end();
  });
}

export async function safeFetch(
  raw: string,
  opts: { timeoutMs?: number; maxBytes?: number; accept?: string; maxRedirects?: number } = {},
): Promise<SafeResponse> {
  const timeoutMs = opts.timeoutMs ?? 8000;
  const maxBytes = opts.maxBytes ?? 1_500_000;
  const accept = opts.accept ?? "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5";
  let url = assertSafeUrl(raw);
  for (let hop = 0; hop <= (opts.maxRedirects ?? 4); hop++) {
    const res = await requestOnce(url, { timeoutMs, maxBytes, accept });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.location;
      if (!loc) throw new SafeFetchError("Redirect without a location.", "REDIRECT");
      url = assertSafeUrl(new URL(loc, url).toString());
      continue;
    }
    return {
      url: url.toString(),
      status: res.status,
      contentType: String(res.headers["content-type"] ?? "").toLowerCase(),
      body: res.body,
    };
  }
  throw new SafeFetchError("Too many redirects.", "REDIRECT");
}
