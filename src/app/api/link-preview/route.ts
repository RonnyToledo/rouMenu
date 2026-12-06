import { NextRequest, NextResponse } from "next/server";
import { fetchPublicResource } from "@/lib/url-public";

interface OGData {
  url: string;
  title: string;
  description: string;
  image: string;
  siteName: string;
  favicon: string;
}

// Rate limit en memoria: 30 requests por minuto por IP (por instancia).
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 30;
const requestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = requestLog.get(ip) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    requestLog.set(ip, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(ip, recent);
  return false;
}

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function extractMetaContent(html: string, property: string): string {
  const ogRegex = new RegExp(
    `<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']*)["']`,
    "i",
  );
  let match = ogRegex.exec(html);
  if (match) return match[1];

  const ogRegexReversed = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*property=["']${property}["']`,
    "i",
  );
  match = ogRegexReversed.exec(html);
  if (match) return match[1];

  const nameRegex = new RegExp(
    `<meta[^>]*name=["']${property}["'][^>]*content=["']([^"']*)["']`,
    "i",
  );
  match = nameRegex.exec(html);
  if (match) return match[1];

  const nameRegexReversed = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*name=["']${property}["']`,
    "i",
  );
  match = nameRegexReversed.exec(html);
  if (match) return match[1];

  return "";
}

function extractTitle(html: string): string {
  const titleMatch = /<title[^>]*>([^<]*)<\/title>/i.exec(html);
  return titleMatch ? titleMatch[1].trim() : "";
}

function extractFavicon(html: string, baseUrl: string): string {
  const iconRegex =
    /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']*)["']/i;
  let match = iconRegex.exec(html);
  if (!match) {
    const iconRegexReversed =
      /<link[^>]*href=["']([^"']*)["'][^>]*rel=["'](?:shortcut )?icon["']/i;
    match = iconRegexReversed.exec(html);
  }

  if (match) {
    const href = match[1];
    if (href.startsWith("http")) return href;
    if (href.startsWith("//")) return `https:${href}`;
    try {
      const url = new URL(baseUrl);
      return `${url.origin}${href.startsWith("/") ? "" : "/"}${href}`;
    } catch {
      return href;
    }
  }

  try {
    const url = new URL(baseUrl);
    return `${url.origin}/favicon.ico`;
  } catch {
    return "";
  }
}

function resolveUrl(src: string, baseUrl: string): string {
  if (!src) return "";
  if (src.startsWith("http")) return src;
  if (src.startsWith("//")) return `https:${src}`;
  try {
    const url = new URL(baseUrl);
    return `${url.origin}${src.startsWith("/") ? "" : "/"}${src}`;
  } catch {
    return src;
  }
}

export async function GET(request: NextRequest) {
  if (isRateLimited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const url = request.nextUrl.searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  try {
    const { buffer, response, finalUrl } = await fetchPublicResource(url, {
      maxBytes: 2 * 1024 * 1024,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RouMenu/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("xhtml")) {
      return NextResponse.json({ error: "URL does not return HTML content" }, { status: 400 });
    }

    const html = buffer.toString("utf-8");

    const ogData: OGData = {
      url: finalUrl.toString(),
      title:
        extractMetaContent(html, "og:title") ||
        extractMetaContent(html, "twitter:title") ||
        extractTitle(html),
      description:
        extractMetaContent(html, "og:description") ||
        extractMetaContent(html, "twitter:description") ||
        extractMetaContent(html, "description"),
      image: resolveUrl(
        extractMetaContent(html, "og:image") || extractMetaContent(html, "twitter:image"),
        finalUrl.toString(),
      ),
      siteName:
        extractMetaContent(html, "og:site_name") ||
        finalUrl.hostname.replace("www.", ""),
      favicon: extractFavicon(html, finalUrl.toString()),
    };

    return NextResponse.json(ogData, {
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "Request timeout" }, { status: 504 });
    }
    return NextResponse.json({ error: "Failed to fetch link preview" }, { status: 500 });
  }
}
