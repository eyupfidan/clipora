import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

const maxBodyBytes = 512 * 1024;
const maxRedirects = 3;
const requestTimeoutMs = 5000;

const blockedRanges: Array<[string, number, "ipv4" | "ipv6"]> = [
  ["0.0.0.0", 8, "ipv4"],
  ["10.0.0.0", 8, "ipv4"],
  ["100.64.0.0", 10, "ipv4"],
  ["127.0.0.0", 8, "ipv4"],
  ["169.254.0.0", 16, "ipv4"],
  ["172.16.0.0", 12, "ipv4"],
  ["192.0.0.0", 24, "ipv4"],
  ["192.0.2.0", 24, "ipv4"],
  ["192.168.0.0", 16, "ipv4"],
  ["198.18.0.0", 15, "ipv4"],
  ["198.51.100.0", 24, "ipv4"],
  ["203.0.113.0", 24, "ipv4"],
  ["224.0.0.0", 4, "ipv4"],
  ["240.0.0.0", 4, "ipv4"],
  ["::", 128, "ipv6"],
  ["::1", 128, "ipv6"],
  ["64:ff9b::", 96, "ipv6"],
  ["100::", 64, "ipv6"],
  ["2001:db8::", 32, "ipv6"],
  ["fc00::", 7, "ipv6"],
  ["fe80::", 10, "ipv6"],
  ["ff00::", 8, "ipv6"]
];

const blockedAddresses = new BlockList();
for (const [network, prefix, family] of blockedRanges) {
  blockedAddresses.addSubnet(network, prefix, family);
}

export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blockedAddresses.check(address, "ipv4");
  if (family === 6) {
    const normalized = address.toLowerCase();
    if (normalized.startsWith("::ffff:")) {
      const mapped = normalized.slice(7);
      if (isIP(mapped) === 4) return isPublicAddress(mapped);
      const [high = "", low = ""] = mapped.split(":");
      const value = (Number.parseInt(high, 16) << 16 | Number.parseInt(low, 16)) >>> 0;
      return isPublicAddress([value >>> 24, value >>> 16 & 255, value >>> 8 & 255, value & 255].join("."));
    }
    return !blockedAddresses.check(address, "ipv6");
  }
  return false;
}

class BlockedAddressError extends Error {
  code = "EBLOCKED";
}

const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) {
      callback(error, "");
      return;
    }

    if (addresses.length === 0 || !addresses.every((entry) => isPublicAddress(entry.address))) {
      callback(new BlockedAddressError(`Blocked non-public address for ${hostname}`), "");
      return;
    }

    if (options.all) {
      callback(null, addresses);
    } else {
      callback(null, addresses[0].address, addresses[0].family);
    }
  });
};

type RawResponse = {
  status: number;
  contentType: string;
  location?: string;
  body: string;
};

function requestOnce(url: URL, headers: Record<string, string>): Promise<RawResponse> {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return Promise.reject(new Error(`Unsupported protocol: ${url.protocol}`));
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(hostname) && !isPublicAddress(hostname)) {
    return Promise.reject(new BlockedAddressError(`Blocked non-public address ${hostname}`));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error: Error | null, response?: RawResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      if (error || !response) reject(error ?? new Error("Empty response"));
      else resolve(response);
    };

    const client = url.protocol === "https:" ? https : http;
    const request = client.request(
      url,
      {
        method: "GET",
        headers: { ...headers, "accept-encoding": "identity" },
        lookup: publicOnlyLookup
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const contentType = String(response.headers["content-type"] ?? "");
        const location = response.headers.location;

        if (status >= 300 && status < 400 && location) {
          response.resume();
          finish(null, { status, contentType, location, body: "" });
          return;
        }

        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          const remaining = maxBodyBytes - size;
          chunks.push(chunk.length > remaining ? chunk.subarray(0, remaining) : chunk);
          size += chunk.length;
          if (size >= maxBodyBytes) {
            response.destroy();
            finish(null, { status, contentType, body: Buffer.concat(chunks).toString("utf8") });
          }
        });
        response.on("end", () => {
          finish(null, { status, contentType, body: Buffer.concat(chunks).toString("utf8") });
        });
        response.on("error", (error) => finish(error));
      }
    );

    const deadline = setTimeout(() => {
      request.destroy(new Error("Request timed out"));
    }, requestTimeoutMs);

    request.on("error", (error) => finish(error));
    request.end();
  });
}

export type PublicFetchResponse = {
  ok: boolean;
  status: number;
  contentType: string;
  url: string;
  body: string;
};

export async function fetchPublicText(
  rawUrl: string,
  headers: Record<string, string> = {}
): Promise<PublicFetchResponse> {
  let url = new URL(rawUrl);

  for (let redirects = 0; redirects <= maxRedirects; redirects += 1) {
    const response = await requestOnce(url, headers);

    if (response.location) {
      url = new URL(response.location, url);
      continue;
    }

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      contentType: response.contentType,
      url: url.toString(),
      body: response.body
    };
  }

  throw new Error("Too many redirects");
}
