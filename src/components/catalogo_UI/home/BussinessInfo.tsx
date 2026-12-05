"use client";

import { useContext, useMemo } from "react";
import Link from "next/link";
import { Clock3, MapPin, Sparkles, type LucideIcon } from "lucide-react";
import { MyContext } from "@/context/MyContext";
import {
  formatBusinessInfo,
  type BusinessInfoItem,
  type BusinessInfoKind,
} from "@/functions/bussinessInfo";

const ICONS: Record<BusinessInfoKind, LucideIcon> = {
  address: MapPin,
  hours: Clock3,
  services: Sparkles,
};

function Row({ kind, title, value, href }: BusinessInfoItem) {
  const Icon = ICONS[kind];
  const cls = "flex items-center gap-3 border-b border-border pb-4";
  const body = (
    <>
      <Icon className="size-4.5 shrink-0 text-foreground" strokeWidth={1.7} />
      <span className="grid gap-1">
        <strong className="text-sm font-semibold text-foreground">
          {title}
        </strong>
        <span className="text-xs text-muted-foreground">{value}</span>
      </span>
    </>
  );

  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function BusinessInfo() {
  const { store } = useContext(MyContext);
  const items = useMemo(() => formatBusinessInfo(store), [store]);

  if (items.length === 0) return null;

  return (
    <section
      id="encuentranos"
      className="mt-10 scroll-mt-24 border-t border-border px-4 pb-12 pt-10 md:grid md:grid-cols-2 md:gap-16"
    >
      <div className="mb-6 md:mb-0">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Encuéntranos
        </span>
        <h2 className="mt-3 font-serif text-3xl font-normal leading-[0.95] tracking-tighter text-foreground md:text-5xl">
          Te estamos
          <br />
          <em className="italic text-muted-foreground">esperando.</em>
        </h2>
      </div>

      <div className="grid content-center gap-4">
        {items.map((item) => (
          <Row key={item.kind} {...item} />
        ))}
      </div>
    </section>
  );
}
