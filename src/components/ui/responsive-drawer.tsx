"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  Drawer,
  DrawerContent,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";

type DrawerProps = React.ComponentProps<typeof Drawer>;

type ResponsiveDrawerContentProps = React.ComponentProps<typeof DrawerContent> & {
  mobileHeight?: "compact" | "standard" | "expanded";
  desktopHeight?: "content" | "full";
};

const mobileHeightClasses = {
  compact: "data-[vaul-drawer-direction=bottom]:min-h-[30dvh] data-[vaul-drawer-direction=bottom]:max-h-[50dvh]",
  standard: "data-[vaul-drawer-direction=bottom]:min-h-[40dvh] data-[vaul-drawer-direction=bottom]:max-h-[60dvh]",
  expanded: "data-[vaul-drawer-direction=bottom]:min-h-[50dvh] data-[vaul-drawer-direction=bottom]:max-h-[80dvh]",
} satisfies Record<NonNullable<ResponsiveDrawerContentProps["mobileHeight"]>, string>;

export function ResponsiveDrawer(props: DrawerProps) {
  const isMobile = useIsMobile();

  return <Drawer {...props} direction={isMobile ? "bottom" : "right"} />;
}

export function ResponsiveDrawerContent({
  className,
  mobileHeight = "standard",
  desktopHeight = "full",
  ...props
}: ResponsiveDrawerContentProps) {
  const isMobile = useIsMobile();

  const responsiveClassName = isMobile
    ? cn(
        "data-[vaul-drawer-direction=bottom]:inset-x-2 data-[vaul-drawer-direction=bottom]:bottom-2 data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:mb-0 data-[vaul-drawer-direction=bottom]:w-auto data-[vaul-drawer-direction=bottom]:max-w-none data-[vaul-drawer-direction=bottom]:rounded-3xl data-[vaul-drawer-direction=bottom]:border",
        mobileHeightClasses[mobileHeight],
      )
    : cn(
        "data-[vaul-drawer-direction=right]:right-2 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:max-w-sm data-[vaul-drawer-direction=right]:h-auto data-[vaul-drawer-direction=right]:min-h-0 data-[vaul-drawer-direction=right]:rounded-3xl data-[vaul-drawer-direction=right]:border",
        desktopHeight === "full"
          ? "data-[vaul-drawer-direction=right]:top-2 data-[vaul-drawer-direction=right]:bottom-2 data-[vaul-drawer-direction=right]:max-h-[calc(100dvh-1rem)]"
          : "data-[vaul-drawer-direction=right]:top-auto data-[vaul-drawer-direction=right]:bottom-2 data-[vaul-drawer-direction=right]:max-h-[80dvh]",
      );

  return (
    <DrawerContent
      {...props}
      className={cn(className, responsiveClassName)}
    />
  );
}
