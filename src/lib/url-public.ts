// lib/url-public.ts
import { lookup } from "node:dns/promises";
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

export async function assertPublicHttpUrl(value: unknown): Promise<URL> {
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

  if (isIP(url.hostname) === 6) {
    throw new Error("La URL no puede apuntar a una dirección IPv6 privada.");
  }

  if (isIP(url.hostname) === 4) {
    if (!isPublicIpv4(url.hostname)) {
      throw new Error("La URL no puede apuntar a una dirección privada.");
    }
    return url;
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(url.hostname, { all: true, family: 4, verbatim: true });
  } catch {
    throw new Error("No se pudo verificar el servidor de esa URL.");
  }

  if (!addresses.length || addresses.some(({ address }) => !isPublicIpv4(address))) {
    throw new Error("La URL apunta a un servidor privado.");
  }

  return url;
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
): Promise<{ buffer: Buffer; response: Response; finalUrl: URL }> {
  let url = await assertPublicHttpUrl(value);
  const started = Date.now();

  for (let redirects = 0; redirects <= maxRedirects; redirects++) {
    if (Date.now() - started > timeoutMs) {
      throw new Error("La solicitud tardó demasiado.");
    }

    const response = await fetch(url.toString(), {
      redirect: "manual",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RouMenu/1.0)",
        ...headers,
      },
      signal: AbortSignal.timeout(Math.max(1000, timeoutMs - (Date.now() - started))),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Redirección sin destino.");
      url = await assertPublicHttpUrl(new URL(location, url).toString());
      continue;
    }

    if (!response.ok) {
      throw new Error(`El servidor respondió ${response.status}.`);
    }

    const contentLength = Number(response.headers.get("content-length") ?? 0);
    if (contentLength && contentLength > maxBytes) {
      throw new Error("El archivo supera el límite permitido.");
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new Error("El archivo supera el límite permitido.");
    }

    return { buffer, response, finalUrl: url };
  }

  throw new Error("Demasiadas redirecciones.");
}
