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
          <BreadcrumbItem
            key={`Bread-${index}`}
            className="flex items-center w-1/3 max-w-fit"
          >
            <BreadcrumbLink asChild>
              <Link
                href={item.link}
                aria-label={item.name === "Inicio" ? "Inicio" : item.name}
                aria-current={index === items.length - 1 ? "page" : undefined}
                className="max-w-28 line-clamp-1 py-1 text-xs hover:transition-colors"
              >
                {item.name === "Inicio" ? (
                  <HomeIcon className="w-3.5 h-3.5" />
                ) : (
                  item.name
                )}
              </Link>
            </BreadcrumbLink>
            {index < items.length - 1 && <BreadcrumbSeparator />}
          </BreadcrumbItem>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
