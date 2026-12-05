"use client";

import { Fragment } from "react";
import { ExternalLink, Globe, Loader2 } from "lucide-react";
import useSWR from "swr";
import Image from "next/image";
import { logoApp } from "@/lib/core/image";

interface OGData {
  url: string;
  title: string;
  description: string;
  image: string;
  siteName: string;
  favicon: string;
}

const fetcher = (url: string) =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error("Failed to fetch");
    return res.json();
  });

function LinkPreviewCard({ url }: { url: string }) {
  const { data, error, isLoading } = useSWR<OGData>(
    `/api/link-preview?url=${encodeURIComponent(url)}`,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
      errorRetryCount: 1,
    },
  );

  if (isLoading) {
    return (
      <div className="not-prose my-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        <Loader2 className="size-4 animate-spin text-slate-500" />
        <span className="text-sm text-slate-500">Cargando vista previa...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="not-prose my-3 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-500 no-underline transition-colors hover:bg-slate-50"
      >
        <Globe className="size-4 shrink-0" />
        <span className="truncate">{url}</span>
        <ExternalLink className="ml-auto size-3.5 shrink-0" />
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="not-prose group my-3 flex overflow-hidden rounded-2xl border border-slate-200 bg-white no-underline transition hover:border-slate-400 hover:shadow-lg hover:shadow-slate-900/5"
    >
      {data.image && (
        <div className="relative block w-24 shrink-0 bg-slate-100">
          <Image
            src={data.image || logoApp}
            alt={data.title || "Vista previa del enlace"}
            width={100}
            height={100}
            unoptimized
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {data.favicon && (
            <Image
              src={data.favicon || logoApp}
              alt=""
              width={16}
              height={16}
              unoptimized
              className="size-4 rounded-sm"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <span className="truncate">{data.siteName}</span>
        </div>
        {data.title && (
          <p className="line-clamp-2 text-sm font-semibold text-slate-950 transition-colors group-hover:text-slate-600">
            {data.title}
          </p>
        )}
        {data.description && (
          <p className="line-clamp-2 text-xs text-slate-500">
            {data.description}
          </p>
        )}
      </div>
      <div className="flex items-center pr-3">
        <ExternalLink className="size-4 text-slate-400 transition-colors group-hover:text-slate-900" />
      </div>
    </a>
  );
}

export function extractLinksFromHTML(html: string): string[] {
  if (!html) return [];
  const regex = /<a\s[^>]*href=["']([^"']+)["'][^>]*>/gi;
  const urls: string[] = [];
  let match;

  while ((match = regex.exec(html)) !== null) {
    const url = match[1];
    if (/^https?:\/\//.test(url) && !urls.includes(url)) urls.push(url);
  }

  return urls;
}

import { sanitizeBlogHtml } from "@/lib/sanitize-html";

const VOID = new Set([
  "br",
  "hr",
  "img",
  "input",
  "meta",
  "link",
  "source",
  "wbr",
  "col",
]);

/**
 * Divide el HTML en bloques de primer nivel (p, ul, h2, blockquote…) llevando
 * la profundidad de etiquetas, para no partir listas ni tablas por la mitad.
 */
function splitTopLevel(html: string): string[] {
  const out: string[] = [];
  const re = /<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi;
  let depth = 0;
  let start = 0;
  let m: RegExpExecArray | null;

  const cut = (end: number) => {
    if (end > start) out.push(html.slice(start, end));
    start = end;
  };

  while ((m = re.exec(html)) !== null) {
    const tag = m[2].toLowerCase();
    if (VOID.has(tag) || m[3]) {
      if (depth === 0) cut(re.lastIndex);
      continue;
    }
    if (m[1]) {
      depth = Math.max(0, depth - 1);
      if (depth === 0) cut(re.lastIndex);
    } else {
      depth++;
    }
  }
  cut(html.length);
  return out;
}

// Los enlaces externos se abren en pestaña nueva. El color y el subrayado
// los aplica `.prose a` desde globals.css.
function externalLinks(html: string): string {
  return html.replace(
    /<a\s([^>]*href=["']https?:\/\/[^"']+["'][^>]*)>/gi,
    '<a $1 target="_blank" rel="noopener noreferrer">',
  );
}

export function HTMLPreviewWithLinkPreviews({ html }: { html: string }) {
  const blocks = splitTopLevel(sanitizeBlogHtml(html));

  return (
    <>
      {blocks.map((block, i) => (
        <Fragment key={i}>
          <div
            className="prose prose-slate max-w-none"
            dangerouslySetInnerHTML={{ __html: externalLinks(block) }}
          />
          {extractLinksFromHTML(block).map((url) => (
            <LinkPreviewCard key={url} url={url} />
          ))}
        </Fragment>
      ))}
    </>
  );
}
