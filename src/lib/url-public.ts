// lib/url-public.ts
import { lookup as dnsLookup } from "node:dns/promises";
import type { LookupAddress, LookupOptions } from "node:dns";
import { Agent as HttpAgent, request as httpRequest } from "node:http";
import type { IncomingMessage } from "node:http";
import { Agent as HttpsAgent, request as httpsRequest } from "node:https";
import { isIP } from "node:net";

const BLOCKED_IPV4_RANGES: Array<[string, number]> = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];

function ipv4Number(address: string): number {
  return address.split(".").reduce((value, part) => (value << 8) | Number(part), 0) >>> 0;
}

export function isPublicIpv4(address: string): boolean {
  if (isIP(address) !== 4) return false;
  const value = ipv4Number(address);
  return !BLOCKED_IPV4_RANGES.some(([network, prefix]) => {
    const mask = (0xffffffff << (32 - prefix)) >>> 0;
    return (value & mask) === (ipv4Number(network) & mask);
  });
}

type ResolvedPublicUrl = { url: URL; address: string };
type PublicResponse = {
  status: number;
  ok: boolean;
  headers: Headers;
  url: string;
};
type PinnedLookupCallback = (
  error: NodeJS.ErrnoException | null,
  address: string | LookupAddress[],
  family?: number,
) => void;

async function resolvePublicHttpUrl(
  value: unknown,
): Promise<ResolvedPublicUrl> {
  let url: URL;
  try {
    url = new URL(String(value ?? "").trim());
  } catch {
    throw new Error("La URL no es válida.");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new Error("Usa una URL pública HTTP o HTTPS.");
  }

  if (url.port && !(
    (url.protocol === "https:" && url.port === "443") ||
    (url.protocol === "http:" && url.port === "80")
  )) {
    throw new Error("Puerto no permitido.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(hostname) === 6) {
    throw new Error("La URL no puede apuntar a una dirección IPv6 privada.");
  }

  if (isIP(hostname) === 4) {
    if (!isPublicIpv4(hostname)) {
      throw new Error("La URL no puede apuntar a una dirección privada.");
    }
    return { url, address: hostname };
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await dnsLookup(hostname, {
      all: true,
      family: 4,
      verbatim: true,
    });
  } catch {
    throw new Error("No se pudo verificar el servidor de esa URL.");
  }

  if (!addresses.length || addresses.some(({ address }) => !isPublicIpv4(address))) {
    throw new Error("La URL apunta a un servidor privado.");
  }

  return { url, address: addresses[0].address };
}

export async function assertPublicHttpUrl(value: unknown): Promise<URL> {
  return (await resolvePublicHttpUrl(value)).url;
}

function requestPinned(
  url: URL,
  address: string,
  headers: Record<string, string>,
  maxBytes: number,
  timeoutMs: number,
): Promise<{ buffer: Buffer; response: PublicResponse }> {
  return new Promise((resolve, reject) => {
    const pinnedLookup = (
      _hostname: string,
      options: LookupOptions,
      callback: PinnedLookupCallback,
    ) => {
      if (options.all) {
        callback(null, [{ address, family: 4 }]);
      } else {
        callback(null, address, 4);
      }
    };
    const agent =
      url.protocol === "https:"
        ? new HttpsAgent({ keepAlive: false, lookup: pinnedLookup })
        : new HttpAgent({ keepAlive: false, lookup: pinnedLookup });
    let settled = false;

    const finish = (
      error: Error | null,
      result?: { buffer: Buffer; response: PublicResponse },
    ) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      agent.destroy();
      if (error) reject(error);
      else if (result) resolve(result);
    };

    const onResponse = (incoming: IncomingMessage) => {
      const responseHeaders = new Headers();
      for (let index = 0; index < incoming.rawHeaders.length; index += 2) {
        responseHeaders.append(
          incoming.rawHeaders[index],
          incoming.rawHeaders[index + 1],
        );
      }

      const status = incoming.statusCode ?? 0;
      if (status >= 300 && status < 400) {
        incoming.destroy();
        finish(null, {
          buffer: Buffer.alloc(0),
          response: {
            status,
            ok: false,
            headers: responseHeaders,
            url: url.toString(),
          },
        });
        return;
      }

      const contentLength = Number(responseHeaders.get("content-length") ?? 0);
      if (contentLength && contentLength > maxBytes) {
        incoming.destroy();
        finish(new Error("El archivo supera el límite permitido."));
        return;
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      incoming.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buffer.byteLength;
        if (totalBytes > maxBytes) {
          incoming.destroy();
          finish(new Error("El archivo supera el límite permitido."));
          return;
        }
        chunks.push(buffer);
      });
      incoming.on("end", () => {
        finish(null, {
          buffer: Buffer.concat(chunks, totalBytes),
          response: {
            status,
            ok: status >= 200 && status < 300,
            headers: responseHeaders,
            url: url.toString(),
          },
        });
      });
      incoming.on("error", (error) => finish(error));
    };

    const requestOptions = {
      agent,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RouMenu/1.0)",
        "Accept-Encoding": "identity",
        ...headers,
        Host: url.host,
      },
    };
    const outgoing =
      url.protocol === "https:"
        ? httpsRequest(url, requestOptions, onResponse)
        : httpRequest(url, requestOptions, onResponse);
    const timer = setTimeout(
      () => outgoing.destroy(new Error("La solicitud tardó demasiado.")),
      timeoutMs,
    );
    outgoing.on("error", (error) => finish(error));
    outgoing.end();
  });
}

export async function fetchPublicResource(
  value: unknown,
  {
    maxBytes = 2 * 1024 * 1024,
    maxRedirects = 3,
    timeoutMs = 8000,
    headers = {},
  }: {
    maxBytes?: number;
    maxRedirects?: number;
    timeoutMs?: number;
    headers?: Record<string, string>;
  } = {},
): Promise<{ buffer: Buffer; response: PublicResponse; finalUrl: URL }> {
  let resolved = await resolvePublicHttpUrl(value);
  const started = Date.now();

  for (let redirects = 0; redirects <= maxRedirects; redirects++) {
    const remainingMs = timeoutMs - (Date.now() - started);
    if (remainingMs <= 0) {
      throw new Error("La solicitud tardó demasiado.");
    }

    const { buffer, response } = await requestPinned(
      resolved.url,
      resolved.address,
      headers,
      maxBytes,
      remainingMs,
    );

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Redirección sin destino.");
      resolved = await resolvePublicHttpUrl(
        new URL(location, resolved.url).toString(),
      );
      continue;
    }

    if (!response.ok) {
      throw new Error(`El servidor respondió ${response.status}.`);
    }

    return { buffer, response, finalUrl: resolved.url };
  }

  throw new Error("Demasiadas redirecciones.");
}
