"use client";

import React, { useState } from "react";
import { ChevronRight } from "lucide-react";
import { InfoSections } from "@/types/InitialStatus";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import SectionIcon from "./SectionIcon";
import SectionCopyButton from "./SectionCopyButton";

export default function InfoSectionDrawer({
  section,
}: {
  section: InfoSections;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between px-4 py-3.5
          border border-border rounded-2xl
          hover:bg-secondary/40 active:bg-secondary/70
          transition-colors text-left group  "
      >
        <div className="flex items-center gap-3">
          {section.icon && (
            <div className="w-7 h-7 rounded-full bg-secondary text-foreground flex items-center justify-center shrink-0">
              <SectionIcon name={section.icon} size={14} />
            </div>
          )}
          <span className="text-[14px] font-medium text-foreground leading-tight">
            {section.label}
          </span>
        </div>
        <ChevronRight
          size={16}
          className="text-muted-foreground group-hover:translate-x-0.5 transition-transform shrink-0"
        />
      </button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-lg px-5 pb-8 pt-2">
            <DrawerHeader className="px-0 pb-4">
              <div className="flex items-center gap-3">
                {section.icon && (
                  <div className="w-9 h-9 rounded-full bg-secondary text-foreground flex items-center justify-center shrink-0">
                    <SectionIcon name={section.icon} size={18} />
                  </div>
                )}
                <DrawerTitle className="text-lg font-semibold text-foreground flex-1">
                  {section.label}
                </DrawerTitle>
                <SectionCopyButton
                  title={section.label ?? ""}
                  content={section.content ?? ""}
                />
              </div>
            </DrawerHeader>

            <div className="text-[14px] text-foreground/80 leading-relaxed whitespace-pre-line max-h-[calc(100vh/2)] overflow-y-auto">
              {section.content || (
                <span className="text-muted-foreground italic">
                  Sin contenido disponible.
                </span>
              )}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
