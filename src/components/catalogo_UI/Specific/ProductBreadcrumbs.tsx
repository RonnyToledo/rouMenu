import React from "react";
import Link from "next/link";
import { HomeIcon } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface BreadcrumbInterface {
  name: string;
  link: string;
}

export default function ProductBreadcrumbs({
  items,
}: {
  items: BreadcrumbInterface[];
}) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, index) => (
          <div
            key={`Bread-${index}`}
            className="flex items-center w-1/3 max-w-fit"
          >
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link
                  href={item.link}
                  className="max-w-28 line-clamp-1 text-[11px] hover:transition-colors"
                >
                  {item.name === "Inicio" ? (
                    <HomeIcon className="w-3.5 h-3.5" />
                  ) : (
                    item.name
                  )}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </div>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
